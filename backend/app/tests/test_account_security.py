import re

import pytest
from sqlalchemy import select

from app.api.v1 import account_security
from app.core.config import settings
from app.core.security import hash_token
from app.models.auth_token import AuthToken
from app.models.user import User
from app.services import mailer
from app.services.account_tokens import create_token

REG = {"full_name": "Test User", "email": "test@example.com", "password": "Passw0rdOK"}
V = "/api/v1/auth"


@pytest.fixture(autouse=True)
def clean(monkeypatch):
    monkeypatch.setattr(settings, "email_backend", "console")
    mailer.OUTBOX.clear()
    account_security.reset_limiters()
    yield
    mailer.OUTBOX.clear()


def register(client, **over):
    return client.post(f"{V}/register", json={**REG, **over})


def auth(client):
    return {"Authorization": f"Bearer {register(client).json()['access_token']}"}


def last_token():
    assert mailer.OUTBOX, "no email was sent"
    m = re.search(r"token=([A-Za-z0-9_\-]+)", mailer.OUTBOX[-1]["text"])
    assert m, "no token link in email"
    return m.group(1)


def test_register_sends_verification_email_and_verify_works(client):
    h = auth(client)
    assert len(mailer.OUTBOX) == 1
    assert mailer.OUTBOX[0]["to"] == "test@example.com"
    assert client.get(f"{V}/me", headers=h).json()["email_verified"] is False
    tok = last_token()
    assert client.post(f"{V}/verify-email", json={"token": tok}).status_code == 200
    assert client.get(f"{V}/me", headers=h).json()["email_verified"] is True
    assert client.post(f"{V}/verify-email", json={"token": tok}).status_code == 400  # one time only
    assert client.post(f"{V}/verify-email", json={"token": "garbage-token-value"}).status_code == 400


def test_resend_verification(client):
    assert client.post(f"{V}/resend-verification").status_code == 401
    h = auth(client)
    first = last_token()
    r = client.post(f"{V}/resend-verification", headers=h)
    assert r.json()["status"] == "sent"
    assert len(mailer.OUTBOX) == 2
    second = last_token()
    assert first != second
    assert client.post(f"{V}/verify-email", json={"token": first}).status_code == 400  # old link cancelled
    assert client.post(f"{V}/verify-email", json={"token": second}).status_code == 200
    assert client.post(f"{V}/resend-verification", headers=h).json()["status"] == "already_verified"
    assert len(mailer.OUTBOX) == 2


def test_forgot_password_does_not_reveal_accounts(client):
    register(client)
    mailer.OUTBOX.clear()
    r1 = client.post(f"{V}/forgot-password", json={"email": "test@example.com"})
    r2 = client.post(f"{V}/forgot-password", json={"email": "nobody@example.com"})
    assert r1.status_code == r2.status_code == 202
    assert r1.json() == r2.json()
    assert len(mailer.OUTBOX) == 1
    assert mailer.OUTBOX[0]["to"] == "test@example.com"


def test_reset_password_full_flow(client):
    register(client)
    client.post(f"{V}/forgot-password", json={"email": "test@example.com"})
    tok = last_token()
    assert client.post(f"{V}/reset-password", json={"token": tok, "password": "short"}).status_code == 422
    assert client.post(f"{V}/reset-password", json={"token": tok, "password": "onlyletters"}).status_code == 422
    assert client.post(f"{V}/reset-password", json={"token": tok, "password": "NewPassw0rd1"}).status_code == 200
    assert client.post(f"{V}/refresh").status_code == 401  # old sessions are logged out
    assert client.post(f"{V}/login", json={"email": "test@example.com", "password": REG["password"]}).status_code == 401
    assert client.post(f"{V}/login", json={"email": "test@example.com", "password": "NewPassw0rd1"}).status_code == 200
    assert client.post(f"{V}/reset-password", json={"token": tok, "password": "AnotherPass1"}).status_code == 400
    with client.testing_session() as db:
        assert db.query(User).one().email_verified is True


def test_verification_token_cannot_reset_password(client):
    register(client)
    tok = last_token()  # this is a verify token
    assert client.post(f"{V}/reset-password", json={"token": tok, "password": "NewPassw0rd1"}).status_code == 400


def test_expired_reset_token_rejected(client):
    register(client)
    with client.testing_session() as db:
        user = db.query(User).one()
        raw = create_token(db, user.id, "reset", -5)
    assert client.post(f"{V}/reset-password", json={"token": raw, "password": "NewPassw0rd1"}).status_code == 400


def test_forgot_password_limits(client):
    register(client)
    mailer.OUTBOX.clear()
    for _ in range(4):
        assert client.post(f"{V}/forgot-password", json={"email": "test@example.com"}).status_code == 202
    assert len(mailer.OUTBOX) == 3  # per-email limit is silent
    account_security.reset_limiters()
    for _ in range(10):
        assert client.post(f"{V}/forgot-password", json={"email": "x@example.com"}).status_code == 202
    assert client.post(f"{V}/forgot-password", json={"email": "x@example.com"}).status_code == 429


def test_cleanup_is_admin_only_and_removes_expired(client):
    h = auth(client)
    assert client.post("/api/v1/admin/cleanup", headers=h).status_code == 403
    with client.testing_session() as db:
        user = db.query(User).one()
        user.role = "admin"
        db.commit()
        raw = create_token(db, user.id, "reset", -5)
    r = client.post("/api/v1/admin/cleanup", headers=h)
    assert r.status_code == 200
    assert r.json()["removed"]["auth_tokens"] >= 1
    with client.testing_session() as db:
        assert db.scalar(select(AuthToken).where(AuthToken.token_hash == hash_token(raw))) is None


def test_tokens_not_exported_and_removed_with_account(client):
    h = auth(client)
    r = client.get("/api/v1/privacy/export", headers=h)
    assert r.status_code == 200
    assert "auth_tokens" not in r.json()["data"]
    assert "token_hash" not in r.text
    d = client.request("DELETE", "/api/v1/privacy/account", json={"confirm": "DELETE"}, headers=h)
    assert d.status_code == 200
    with client.testing_session() as db:
        assert db.scalars(select(AuthToken)).all() == []