import re

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field, field_validator
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import hash_password
from app.core.window_limit import WindowLimiter
from app.database.session import get_db
from app.models.user import RefreshToken, User
from app.services.account_tokens import consume_token, queue_reset_email, queue_verification_email
from app.services.cleanup import maybe_cleanup
from app.services.notifications import notify

router = APIRouter(prefix="/auth", tags=["account-security"])

ip_limiter = WindowLimiter(10, 900)
email_limiter = WindowLimiter(3, 900)
resend_limiter = WindowLimiter(3, 900)
verify_limiter = WindowLimiter(30, 900)

BAD_LINK = "This link is invalid or has expired."


def reset_limiters() -> None:
    for limiter in (ip_limiter, email_limiter, resend_limiter, verify_limiter):
        limiter.reset()


def _ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


class TokenIn(BaseModel):
    token: str = Field(min_length=10, max_length=200)


class ForgotIn(BaseModel):
    email: EmailStr


class ResetIn(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    password: str

    @field_validator("password")
    @classmethod
    def password_ok(cls, v: str) -> str:
        if len(v) < 8 or len(v) > 128:
            raise ValueError("Password must be 8 to 128 characters")
        if not re.search(r"[A-Za-z]", v) or not re.search(r"[0-9]", v):
            raise ValueError("Password must include a letter and a number")
        return v


@router.post("/verify-email")
def verify_email(body: TokenIn, request: Request, db: Session = Depends(get_db)) -> dict:
    verify_limiter.check(_ip(request))
    user = consume_token(db, body.token, "verify")
    if user is None:
        raise HTTPException(status_code=400, detail=BAD_LINK)
    user.email_verified = True
    db.commit()
    notify(db, user.id, "account", "Email verified", "Thank you for confirming your email address.")
    return {"status": "verified"}


@router.post("/resend-verification")
def resend_verification(background_tasks: BackgroundTasks, db: Session = Depends(get_db), user: User = Depends(get_current_user)) -> dict:
    if user.email_verified:
        return {"status": "already_verified"}
    resend_limiter.check(user.id)
    queue_verification_email(db, user, background_tasks)
    return {"status": "sent"}


@router.post("/forgot-password", status_code=202)
def forgot_password(body: ForgotIn, request: Request, background_tasks: BackgroundTasks, db: Session = Depends(get_db)) -> dict:
    ip_limiter.check(_ip(request))
    email = body.email.lower()
    user = db.scalar(select(User).where(User.email == email))
    if user is not None and user.is_active and email_limiter.allow(email):
        queue_reset_email(db, user, background_tasks)
    maybe_cleanup(db)
    # Same reply whether or not the email exists, so nobody can probe for accounts.
    return {"status": "If an account with that email exists, a reset link has been sent."}


@router.post("/reset-password")
def reset_password(body: ResetIn, request: Request, db: Session = Depends(get_db)) -> dict:
    verify_limiter.check(_ip(request))
    user = consume_token(db, body.token, "reset")
    if user is None:
        raise HTTPException(status_code=400, detail=BAD_LINK)
    user.password_hash = hash_password(body.password)
    user.email_verified = True  # they proved they own this inbox
    db.execute(update(RefreshToken).where(RefreshToken.user_id == user.id, RefreshToken.revoked.is_(False)).values(revoked=True))
    db.commit()
    notify(db, user.id, "account", "Password changed", "Your password was changed. All other devices were logged out.")
    return {"status": "password_updated"}