from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.ai_deps import get_ai_provider
from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.chat import ChatMessage, ChatSession
from app.models.user import User, utcnow
from app.schemas.chat import ChatMessageOut, ChatReplyOut, ChatRequest, ChatSessionDetail, ChatSessionOut
from app.services.ai.base import AIError, AIProvider
from app.services.assistant import HISTORY_LIMIT, run_assistant

router = APIRouter(prefix="/assistant", tags=["assistant"])
DAILY_LIMIT = 50


def _own_session(db: Session, user: User, session_id: str) -> ChatSession:
    session = db.get(ChatSession, session_id)
    if session is None or session.user_id != user.id:
        raise HTTPException(status_code=404, detail="Chat not found")
    return session


@router.post("/chat", response_model=ChatReplyOut, status_code=201)
def chat(
    body: ChatRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    provider: AIProvider = Depends(get_ai_provider),
) -> ChatReplyOut:
    since = utcnow() - timedelta(days=1)
    used = db.scalar(
        select(func.count())
        .select_from(ChatMessage)
        .join(ChatSession, ChatMessage.session_id == ChatSession.id)
        .where(ChatSession.user_id == user.id, ChatMessage.role == "user", ChatMessage.created_at >= since)
    )
    if (used or 0) >= DAILY_LIMIT:
        raise HTTPException(status_code=429, detail="Daily assistant limit reached. Please try again tomorrow.")

    session = _own_session(db, user, body.session_id) if body.session_id else None
    history: list[tuple[str, str]] = []
    if session is not None:
        rows = db.scalars(
            select(ChatMessage).where(ChatMessage.session_id == session.id).order_by(ChatMessage.position.desc()).limit(HISTORY_LIMIT)
        )
        history = [(m.role, m.content) for m in reversed(list(rows))]

    try:
        reply = run_assistant(provider, db, user, history, body.message)
    except AIError as e:
        raise HTTPException(status_code=503, detail=str(e)) from None

    if session is None:
        session = ChatSession(user_id=user.id, title=" ".join(body.message.split())[:60])
        db.add(session)
        db.flush()
        position = 1
    else:
        last = db.scalar(select(func.max(ChatMessage.position)).where(ChatMessage.session_id == session.id)) or 0
        position = last + 1
    user_msg = ChatMessage(session_id=session.id, position=position, role="user", content=body.message)
    bot_msg = ChatMessage(session_id=session.id, position=position + 1, role="assistant", content=reply)
    session.updated_at = utcnow()
    db.add_all([user_msg, bot_msg])
    db.commit()
    db.refresh(user_msg)
    db.refresh(bot_msg)
    db.refresh(session)
    return ChatReplyOut(
        session_id=session.id,
        title=session.title,
        user_message=ChatMessageOut.model_validate(user_msg),
        assistant_message=ChatMessageOut.model_validate(bot_msg),
    )


@router.get("/sessions", response_model=list[ChatSessionOut])
def list_sessions(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[ChatSession]:
    rows = db.scalars(select(ChatSession).where(ChatSession.user_id == user.id).order_by(ChatSession.updated_at.desc()).limit(100))
    return list(rows)


@router.get("/sessions/{session_id}", response_model=ChatSessionDetail)
def get_session(session_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> ChatSession:
    return _own_session(db, user, session_id)


@router.delete("/sessions/{session_id}", status_code=204)
def delete_session(session_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    db.delete(_own_session(db, user, session_id))
    db.commit()