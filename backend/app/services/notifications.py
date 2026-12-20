import logging

from sqlalchemy.orm import Session

from app.models.notification import Notification

logger = logging.getLogger("mysticai.notifications")


def notify(db: Session, user_id: str, kind: str, title: str, body: str = "") -> None:
    """Best effort: a failed notification never breaks the main action."""
    try:
        db.add(Notification(user_id=user_id, kind=kind, title=title[:120], body=body[:300]))
        db.commit()
    except Exception:
        db.rollback()
        logger.exception("Could not save notification")