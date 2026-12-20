import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import func, select, text, update
from sqlalchemy.orm import Session

from app.api.deps import require_admin
from app.core.config import settings
from app.database.session import get_db
from app.models.feedback import Feedback
from app.models.user import RefreshToken, User
from app.services.data_tables import as_utc, find_table, last_days

router = APIRouter(prefix="/admin", tags=["admin"])
STARTED_AT = datetime.now(timezone.utc)


@router.get("/ping")
def admin_ping(_: User = Depends(require_admin)) -> dict[str, str]:
    return {"status": "admin ok"}


def _count(db: Session, table) -> int:
    if table is None:
        return 0
    return int(db.scalar(select(func.count()).select_from(table)) or 0)


def _modules():
    return {
        "dreams": find_table("dream"),
        "palm": find_table("palm"),
        "chats": find_table(exact="chat_sessions"),
        "reports": find_table("report"),
    }


@router.get("/overview")
def overview(db: Session = Depends(get_db), _: User = Depends(require_admin)) -> dict:
    users = db.scalars(select(User)).all()
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    mods = _modules()
    new_feedback = db.scalar(select(func.count()).select_from(Feedback).where(Feedback.status == "new")) or 0
    return {
        "users": {
            "total": len(users),
            "active": sum(1 for u in users if u.is_active),
            "admins": sum(1 for u in users if u.role == "admin"),
            "new_7d": sum(1 for u in users if as_utc(u.created_at) >= week_ago),
        },
        "content": {name: _count(db, t) for name, t in mods.items()},
        "feedback_new": int(new_feedback),
    }


@router.get("/analytics")
def analytics(days: int = Query(14, ge=3, le=60), db: Session = Depends(get_db), _: User = Depends(require_admin)) -> dict:
    labels = last_days(days)
    series: dict[str, list[dict]] = {}
    totals: dict[str, int] = {}

    def per_day(created_values) -> list[dict]:
        counts = {d: 0 for d in labels}
        for dt in created_values:
            if dt is None:
                continue
            key = as_utc(dt).date().isoformat()
            if key in counts:
                counts[key] += 1
        return [{"date": d, "count": counts[d]} for d in labels]

    for name, table in _modules().items():
        if table is None or "created_at" not in table.c:
            series[name] = per_day([])
            totals[name] = 0
            continue
        values = db.scalars(select(table.c.created_at).order_by(table.c.created_at.desc()).limit(20000)).all()
        series[name] = per_day(values)
        totals[name] = _count(db, table)
    signups = db.scalars(select(User.created_at)).all()
    series["signups"] = per_day(signups)
    totals["signups"] = len(signups)
    return {"days": labels, "series": series, "totals": totals}


@router.get("/system-health")
def system_health(db: Session = Depends(get_db), _: User = Depends(require_admin)) -> dict:
    checks: list[dict] = []
    try:
        db.execute(text("SELECT 1"))
        checks.append({"name": "Database", "ok": True, "detail": "Connected (" + db.get_bind().dialect.name + ")"})
    except Exception:
        checks.append({"name": "Database", "ok": False, "detail": "Cannot run a query"})
    try:
        version = db.execute(text("SELECT version_num FROM alembic_version")).scalar()
        checks.append({"name": "Migrations", "ok": bool(version), "detail": f"Version {version}" if version else "No version found"})
    except Exception:
        checks.append({"name": "Migrations", "ok": False, "detail": "alembic_version table not found. Run alembic upgrade head"})
    key = getattr(settings, "gemini_api_key", None) or getattr(settings, "GEMINI_API_KEY", None) or os.getenv("GEMINI_API_KEY")
    checks.append({"name": "AI key (Gemini)", "ok": bool(key), "detail": "Key is set" if key else "GEMINI_API_KEY is missing in backend/.env"})
    backend_dir = Path(__file__).resolve().parents[3]
    found = None
    for folder in ("models", "app"):
        base = backend_dir / folder
        if base.exists():
            for pattern in ("*.task", "*.tflite"):
                hit = next(base.rglob(pattern), None)
                if hit:
                    found = hit.name
                    break
        if found:
            break
    checks.append({"name": "Hand model file", "ok": bool(found), "detail": found or "Not found. Run python download_models.py"})
    uptime = int((datetime.now(timezone.utc) - STARTED_AT).total_seconds())
    return {"ok": all(c["ok"] for c in checks), "checks": checks, "uptime_seconds": uptime, "app": settings.app_name}


class UserPatch(BaseModel):
    role: Literal["user", "admin"] | None = None
    is_active: bool | None = None


def _user_dict(u: User) -> dict:
    return {
        "id": u.id, "email": u.email, "full_name": u.full_name, "role": u.role,
        "is_active": u.is_active, "created_at": u.created_at.isoformat(),
    }


@router.get("/users")
def list_users(q: str = Query("", max_length=100), db: Session = Depends(get_db), _: User = Depends(require_admin)) -> list[dict]:
    stmt = select(User).order_by(User.created_at.desc()).limit(200)
    if q.strip():
        like = f"%{q.strip().lower()}%"
        stmt = select(User).where(func.lower(User.email).like(like) | func.lower(User.full_name).like(like)).order_by(User.created_at.desc()).limit(200)
    return [_user_dict(u) for u in db.scalars(stmt).all()]


@router.patch("/users/{user_id}")
def patch_user(user_id: str, body: UserPatch, db: Session = Depends(get_db), admin: User = Depends(require_admin)) -> dict:
    target = db.get(User, user_id)
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot change your own role or status.")
    if body.role is not None:
        target.role = body.role
    if body.is_active is not None:
        target.is_active = body.is_active
        if not body.is_active:
            db.execute(update(RefreshToken).where(RefreshToken.user_id == target.id).values(revoked=True))
    db.commit()
    db.refresh(target)
    return _user_dict(target)


class FeedbackPatch(BaseModel):
    status: Literal["new", "reviewed"]


def _feedback_dict(f: Feedback, email: str | None) -> dict:
    return {
        "id": f.id, "kind": f.kind, "message": f.message, "status": f.status,
        "user_email": email, "created_at": f.created_at.isoformat(),
    }


@router.get("/feedback")
def list_feedback(status: Literal["all", "new", "reviewed"] = "all", db: Session = Depends(get_db), _: User = Depends(require_admin)) -> list[dict]:
    stmt = select(Feedback, User.email).join(User, User.id == Feedback.user_id, isouter=True).order_by(Feedback.created_at.desc()).limit(200)
    if status != "all":
        stmt = stmt.where(Feedback.status == status)
    return [_feedback_dict(f, email) for f, email in db.execute(stmt).all()]


@router.patch("/feedback/{feedback_id}")
def patch_feedback(feedback_id: str, body: FeedbackPatch, db: Session = Depends(get_db), _: User = Depends(require_admin)) -> dict:
    item = db.get(Feedback, feedback_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Feedback not found")
    item.status = body.status
    db.commit()
    email = db.get(User, item.user_id).email if item.user_id and db.get(User, item.user_id) else None
    return _feedback_dict(item, email)


@router.delete("/feedback/{feedback_id}", status_code=204)
def delete_feedback(feedback_id: str, db: Session = Depends(get_db), _: User = Depends(require_admin)) -> None:
    item = db.get(Feedback, feedback_id)
    if item is None:
        raise HTTPException(status_code=404, detail="Feedback not found")
    db.delete(item)
    db.commit()