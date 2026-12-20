from typing import Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.chat import ChatSession
from app.models.dream import Dream
from app.models.palm import PalmReading
from app.models.report import Report
from app.models.user import User
from app.schemas.library import HistoryItem

router = APIRouter(prefix="/history", tags=["history"])
LIMIT = 100


def _text(value: object, limit: int = 140) -> str:
    return str(value or "").strip()[:limit]


@router.get("", response_model=list[HistoryItem])
def history(
    kind: Literal["all", "palm", "dream", "numerology", "chat"] = "all",
    q: str = Query("", max_length=100),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[HistoryItem]:
    items: list[HistoryItem] = []
    if kind in ("all", "dream"):
        for d in db.scalars(select(Dream).where(Dream.user_id == user.id).order_by(Dream.created_at.desc()).limit(LIMIT)):
            interp = d.interpretation if isinstance(d.interpretation, dict) else {}
            items.append(HistoryItem(kind="dream", id=d.id, title=d.title, subtitle=_text(interp.get("summary")), created_at=d.created_at))
    if kind in ("all", "palm"):
        for r in db.scalars(select(PalmReading).where(PalmReading.user_id == user.id).order_by(PalmReading.created_at.desc()).limit(LIMIT)):
            res = r.result if isinstance(r.result, dict) else {}
            element = res.get("element") if isinstance(res.get("element"), dict) else {}
            name = _text(element.get("title"), 60) or "Palm reading"
            items.append(HistoryItem(kind="palm", id=r.id, title=f"{name} - {r.hand_side} hand", subtitle=_text(element.get("summary")), created_at=r.created_at))
    if kind in ("all", "chat"):
        for s in db.scalars(select(ChatSession).where(ChatSession.user_id == user.id).order_by(ChatSession.updated_at.desc()).limit(LIMIT)):
            items.append(HistoryItem(kind="chat", id=s.id, title=s.title, subtitle="Assistant chat", created_at=s.updated_at))
    if kind in ("all", "numerology"):
        rows = db.scalars(select(Report).where(Report.user_id == user.id, Report.kind == "numerology").order_by(Report.created_at.desc()).limit(LIMIT))
        for r in rows:
            content = r.content if isinstance(r.content, dict) else {}
            items.append(HistoryItem(kind="numerology", id=r.id, title=r.title, subtitle=_text(content.get("subtitle")), created_at=r.created_at))
    needle = q.strip().lower()
    if needle:
        items = [i for i in items if needle in i.title.lower() or needle in i.subtitle.lower()]
    items.sort(key=lambda i: i.created_at, reverse=True)
    return items[:LIMIT]