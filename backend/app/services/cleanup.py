import logging
import time
from datetime import timedelta

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.models.auth_token import AuthToken
from app.models.notification import Notification
from app.models.user import RefreshToken, utcnow

logger = logging.getLogger("mysticai.cleanup")
READ_NOTIFICATION_DAYS = 90
_last_run = 0.0


def cleanup_old_data(db: Session) -> dict[str, int]:
    """Removes used or expired tokens, revoked or expired refresh tokens and old read notifications."""
    now = utcnow()
    removed = {
        "auth_tokens": db.execute(delete(AuthToken).where(AuthToken.used.is_(True) | (AuthToken.expires_at < now))).rowcount or 0,
        "refresh_tokens": db.execute(delete(RefreshToken).where(RefreshToken.revoked.is_(True) | (RefreshToken.expires_at < now))).rowcount or 0,
        "notifications": db.execute(
            delete(Notification).where(Notification.is_read.is_(True), Notification.created_at < now - timedelta(days=READ_NOTIFICATION_DAYS))
        ).rowcount or 0,
    }
    db.commit()
    return removed


def maybe_cleanup(db: Session, every_seconds: int = 3600) -> None:
    """Light housekeeping, at most once per hour. Never raises."""
    global _last_run
    if time.monotonic() - _last_run < every_seconds and _last_run != 0.0:
        return
    _last_run = time.monotonic()
    try:
        cleanup_old_data(db)
    except Exception:
        db.rollback()
        logger.exception("Cleanup failed")