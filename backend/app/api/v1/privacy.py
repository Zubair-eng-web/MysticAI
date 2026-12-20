import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.auth_token import AuthToken
from app.models.user import RefreshToken, User
from app.services.data_tables import owned_tables, owner_clause

router = APIRouter(prefix="/privacy", tags=["privacy"])


class ConfirmIn(BaseModel):
    confirm: str


def _wipe_user_data(db: Session, user_id: str) -> dict[str, int]:
    removed: dict[str, int] = {}
    for table in reversed(owned_tables()):  # children first
        clause = owner_clause(table, user_id)
        if clause is None:
            continue
        result = db.execute(delete(table).where(clause))
        removed[table.name] = result.rowcount or 0
    return removed


@router.get("/export")
def export_data(db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> Response:
    data: dict = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "account": {
            "id": user.id, "email": user.email, "full_name": user.full_name, "role": user.role,
            "preferred_language": user.preferred_language, "created_at": user.created_at.isoformat(),
        },
        "data": {},
    }
    for table in owned_tables():
        clause = owner_clause(table, user.id)
        if clause is None:
            continue
        rows = db.execute(select(table).where(clause)).mappings().all()
        data["data"][table.name] = [dict(r) for r in rows]
    body = json.dumps(data, default=str, indent=2, ensure_ascii=False)
    return Response(
        content=body,
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="mysticai-export.json"'},
    )


@router.delete("/data")
def delete_my_data(body: ConfirmIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict:
    if body.confirm != "DELETE":
        raise HTTPException(status_code=400, detail='Type DELETE to confirm.')
    removed = _wipe_user_data(db, user.id)
    db.commit()
    return {"status": "deleted", "removed": removed}


@router.delete("/account")
def delete_my_account(body: ConfirmIn, response: Response, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict:
    if body.confirm != "DELETE":
        raise HTTPException(status_code=400, detail='Type DELETE to confirm.')
    if user.role == "admin":
        admins = db.scalars(select(User).where(User.role == "admin", User.is_active == True)).all()  # noqa: E712
        if len(admins) <= 1:
            raise HTTPException(status_code=400, detail="You are the only admin. Make another user admin first.")
    _wipe_user_data(db, user.id)
    db.execute(delete(RefreshToken).where(RefreshToken.user_id == user.id))
    db.execute(delete(AuthToken).where(AuthToken.user_id == user.id))
    db.execute(delete(User).where(User.id == user.id))
    db.commit()
    return {"status": "account deleted"}