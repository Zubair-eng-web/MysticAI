from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.ai_deps import get_ai_provider
from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.dream import Dream
from app.models.user import User, utcnow
from app.schemas.dream import DreamOut, DreamRequest
from app.services.ai.base import AIError, AIProvider
from app.services.notifications import notify
from app.services.dream import interpret_dream

router = APIRouter(prefix="/dreams", tags=["dreams"])
DAILY_LIMIT = 20


@router.post("/interpret", response_model=DreamOut, status_code=201)
def interpret(
    body: DreamRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    provider: AIProvider = Depends(get_ai_provider),
) -> Dream:
    since = utcnow() - timedelta(days=1)
    used = db.scalar(select(func.count()).select_from(Dream).where(Dream.user_id == user.id, Dream.created_at >= since))
    if (used or 0) >= DAILY_LIMIT:
        raise HTTPException(status_code=429, detail="Daily dream limit reached. Please try again tomorrow.")
    try:
        result = interpret_dream(provider, body)
    except AIError as e:
        raise HTTPException(status_code=503, detail=str(e)) from None
    dream = Dream(
        user_id=user.id,
        title=body.title,
        description=body.description,
        dream_date=body.dream_date,
        emotions=body.emotions,
        category=body.category,
        language=body.language,
        interpretation=result.model_dump(),
    )
    db.add(dream)
    db.commit()
    db.refresh(dream)
    notify(db, user.id, "dream", "Dream reflection saved", dream.title)
    return dream


@router.get("", response_model=list[DreamOut])
def list_dreams(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[Dream]:
    rows = db.scalars(select(Dream).where(Dream.user_id == user.id).order_by(Dream.created_at.desc()).limit(100))
    return list(rows)


def _own(db: Session, user: User, dream_id: str) -> Dream:
    dream = db.get(Dream, dream_id)
    if dream is None or dream.user_id != user.id:
        raise HTTPException(status_code=404, detail="Dream not found")
    return dream


@router.get("/{dream_id}", response_model=DreamOut)
def get_dream(dream_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Dream:
    return _own(db, user, dream_id)


@router.delete("/{dream_id}", status_code=204)
def delete_dream(dream_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    db.delete(_own(db, user, dream_id))
    db.commit()