import secrets
from datetime import timedelta

from fastapi import BackgroundTasks
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_token
from app.models.auth_token import AuthToken
from app.models.user import User, utcnow
from app.services.data_tables import as_utc
from app.services.mailer import send_email

VERIFY_MINUTES = 24 * 60
RESET_MINUTES = 60


def create_token(db: Session, user_id: str, kind: str, minutes: int) -> str:
    """Creates a new one-time token and cancels older unused tokens of the same kind. Returns the raw token."""
    db.execute(update(AuthToken).where(AuthToken.user_id == user_id, AuthToken.kind == kind, AuthToken.used.is_(False)).values(used=True))
    raw = secrets.token_urlsafe(32)
    db.add(AuthToken(user_id=user_id, kind=kind, token_hash=hash_token(raw), expires_at=utcnow() + timedelta(minutes=minutes)))
    db.commit()
    return raw


def consume_token(db: Session, raw: str, kind: str) -> User | None:
    """Marks the token used and returns its user, or None if invalid, used or expired. The caller commits."""
    row = db.scalar(select(AuthToken).where(AuthToken.token_hash == hash_token(raw), AuthToken.kind == kind))
    if row is None or row.used or as_utc(row.expires_at) < utcnow():
        return None
    user = db.get(User, row.user_id)
    if user is None or not user.is_active:
        return None
    row.used = True
    return user


def _link(path: str, raw: str) -> str:
    return f"{settings.frontend_url.rstrip('/')}{path}?token={raw}"


def queue_verification_email(db: Session, user: User, background_tasks: BackgroundTasks) -> None:
    raw = create_token(db, user.id, "verify", VERIFY_MINUTES)
    body = (
        f"Hi {user.full_name},\n\n"
        "Please confirm your email address for MysticAI by opening this link (valid for 24 hours):\n\n"
        f"{_link('/verify-email', raw)}\n\n"
        "If you did not create this account, you can ignore this email."
    )
    background_tasks.add_task(send_email, user.email, "Verify your MysticAI email", body)


def queue_reset_email(db: Session, user: User, background_tasks: BackgroundTasks) -> None:
    raw = create_token(db, user.id, "reset", RESET_MINUTES)
    body = (
        f"Hi {user.full_name},\n\n"
        "We received a request to reset your MysticAI password. Open this link (valid for 1 hour, works once):\n\n"
        f"{_link('/reset-password', raw)}\n\n"
        "If you did not ask for this, you can ignore this email. Your password stays the same."
    )
    background_tasks.add_task(send_email, user.email, "Reset your MysticAI password", body)