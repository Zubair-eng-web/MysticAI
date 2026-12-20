from datetime import timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.rate_limit import auth_limiter
from app.core.security import (
    create_access_token,
    hash_password,
    hash_token,
    new_refresh_token,
    verify_password,
)
from app.database.session import get_db
from app.models.user import RefreshToken, User, utcnow
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserOut
from app.services.account_tokens import queue_verification_email

router = APIRouter(prefix="/auth", tags=["auth"])
COOKIE = "refresh_token"
DUMMY_HASH = hash_password("dummy-password-for-timing")


def _issue_refresh(db: Session, response: Response, user: User) -> None:
    raw = new_refresh_token()
    db.add(RefreshToken(
        user_id=user.id,
        token_hash=hash_token(raw),
        expires_at=utcnow() + timedelta(days=settings.refresh_token_days),
    ))
    db.commit()
    response.set_cookie(
        COOKIE, raw,
        max_age=settings.refresh_token_days * 86400,
        httponly=True, secure=settings.cookie_secure, samesite="lax", path="/api/v1/auth",
    )


def _auth_response(user: User) -> AuthResponse:
    return AuthResponse(access_token=create_access_token(user.id, user.role), user=UserOut.model_validate(user))


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(body: RegisterRequest, request: Request, response: Response, background_tasks: BackgroundTasks, db: Session = Depends(get_db)) -> AuthResponse:
    auth_limiter.check(request)
    email = body.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(email=email, full_name=body.full_name, password_hash=hash_password(body.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    queue_verification_email(db, user, background_tasks)
    _issue_refresh(db, response, user)
    return _auth_response(user)


@router.post("/login", response_model=AuthResponse)
def login(body: LoginRequest, request: Request, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    auth_limiter.check(request)
    user = db.scalar(select(User).where(User.email == body.email.lower()))
    ok = verify_password(body.password, user.password_hash if user else DUMMY_HASH)
    if not user or not ok or not user.is_active:
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    _issue_refresh(db, response, user)
    return _auth_response(user)


@router.post("/refresh", response_model=AuthResponse)
def refresh(request: Request, response: Response, db: Session = Depends(get_db)) -> AuthResponse:
    raw = request.cookies.get(COOKIE)
    if not raw:
        raise HTTPException(status_code=401, detail="No refresh token")
    token = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw)))
    if token is None or token.revoked or token.expires_at.replace(tzinfo=token.expires_at.tzinfo or utcnow().tzinfo) < utcnow():
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user = db.get(User, token.user_id)
    if user is None or not user.is_active:
        raise HTTPException(status_code=401, detail="Account not available")
    token.revoked = True
    db.commit()
    _issue_refresh(db, response, user)
    return _auth_response(user)


@router.post("/logout", status_code=204)
def logout(request: Request, response: Response, db: Session = Depends(get_db)) -> None:
    raw = request.cookies.get(COOKIE)
    if raw:
        token = db.scalar(select(RefreshToken).where(RefreshToken.token_hash == hash_token(raw)))
        if token:
            token.revoked = True
            db.commit()
    response.delete_cookie(COOKIE, path="/api/v1/auth")


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> User:
    return user
