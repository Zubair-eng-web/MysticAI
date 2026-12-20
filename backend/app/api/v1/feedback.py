from datetime import datetime, timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.feedback import Feedback
from app.models.user import User
from app.services.data_tables import as_utc

router = APIRouter(prefix="/feedback", tags=["feedback"])
DAILY_LIMIT = 10


class FeedbackIn(BaseModel):
    kind: Literal["bug", "idea", "other"] = "other"
    message: str = Field(min_length=5, max_length=2000)


@router.post("", status_code=201)
def send_feedback(body: FeedbackIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict:
    since = datetime.now(timezone.utc) - timedelta(days=1)
    recent = db.scalars(select(Feedback.created_at).where(Feedback.user_id == user.id)).all()
    if sum(1 for d in recent if as_utc(d) >= since) >= DAILY_LIMIT:
        raise HTTPException(status_code=429, detail="Feedback limit reached for today. Please try again tomorrow.")
    item = Feedback(user_id=user.id, kind=body.kind, message=body.message.strip())
    db.add(item)
    db.commit()
    return {"id": item.id, "status": "received"}