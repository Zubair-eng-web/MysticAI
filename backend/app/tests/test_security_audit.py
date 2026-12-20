import re
import time

import jwt
import pytest

from app.core.config import Settings, check_production_settings, settings
from app.core.rate_limit import auth_limiter
from app.main import app
from app.models.chat import ChatSession
from app.models.notification import Notification
from app.models.palm import PalmReading
from app.models.user import User
from app.services import mailer

V = "/api/v1"
PUBLIC = {"/auth/register", "/auth/login", "/auth/refresh", "/auth/logout",
          "/auth/forgot-password", "/auth/reset-password", "/auth/verify-email"}
PW = "Passw0rdOK"


@pytest.fixture(autouse=True)
def quiet(monkeypatch):
    monkeypatch.setattr(settings, "email_backend", "console")
    mailer.OUTBOX.clear()
    yield
    mailer.OUTBOX.clear()


def routes():
    out = []
    for path, item in app.openapi()["paths"].items():
        if not path.startswith(V):
            continue
        for method in item:
            if method.lower() in {"get", "post", "put", "patch", "delete"}:
                out.append((method.upper(), path))
    return sorted(out)


def fill(path):
    return re.sub(r"\{[^}]+\}", "x", path)


def make_user(client, email):
    r = client.post(f"{V}/auth/register", json={"full_name": "Some User", "email": email, "password": PW})
    assert r.status_code == 201, r.text
    body = r.json()
    return body["user"]["id"], {"Authorization": f"Bearer {body['access_token']}"}


def token(uid, key=None, role="user", kind="access", exp=600):
    now = int(time.time())
    return jwt.encode({"sub": uid, "role": role, "type": kind, "iat": now, "exp": now + exp}, key or settings.secret_key, algorithm="HS256")


def test_every_route_needs_login(client):
    assert len(routes()) > 30
    failures = []
    for method, path in routes():
        if path[len(V):] in PUBLIC:
            continue
        try:
            code = client.request(method, fill(path)).status_code
        except Exception as e:
            failures.append(f"{method} {path} raised {type(e).__name__}")
            continue
        if code != 401:
            failures.append(f"{method} {path} -> {code}")
    assert not failures, "Routes that do not answer 401 without login:\n" + "\n".join(failures)


def test_admin_routes_forbidden_for_normal_user(client):
    _, h = make_user(client, "plain@example.com")
    failures = []
    admin_routes = [(m, p) for m, p in routes() if p.startswith(f"{V}/admin")]
    assert len(admin_routes) >= 8
    for method, path in admin_routes:
        try:
            code = client.request(method, fill(path), headers=h).status_code
        except Exception as e:
            failures.append(f"{method} {path} raised {type(e).__name__}")
            continue
        if code != 403:
            failures.append(f"{method} {path} -> {code}")
    assert not failures, "Admin routes open to normal users:\n" + "\n".join(failures)


def test_user_cannot_touch_another_users_data(client):
    a_id, ha = make_user(client, "usera@example.com")
    _, hb = make_user(client, "userb@example.com")
    with client.testing_session() as db:
        palm = PalmReading(user_id=a_id, hand_side="right", result={})
        chat = ChatSession(user_id=a_id, title="private chat of A")
        note = Notification(user_id=a_id, kind="test", title="private note of A")
        db.add_all([palm, chat, note])
        db.commit()
        palm_id, chat_id, note_id = palm.id, chat.id, note.id

    assert client.get(f"{V}/palm/readings/{palm_id}", headers=hb).status_code == 404
    assert client.delete(f"{V}/palm/readings/{palm_id}", headers=hb).status_code == 404
    assert client.get(f"{V}/assistant/sessions/{chat_id}", headers=hb).status_code == 404
    assert client.delete(f"{V}/assistant/sessions/{chat_id}", headers=hb).status_code == 404
    assert client.post(f"{V}/notifications/{note_id}/read", headers=hb).status_code == 404
    assert client.delete(f"{V}/notifications/{note_id}", headers=hb).status_code == 404

    for url in ("/palm/readings", "/assistant/sessions", "/notifications", "/history", "/privacy/export"):
        text = client.get(f"{V}{url}", headers=hb).text
        assert palm_id not in text and chat_id not in text and note_id not in text, url
        assert "private chat of A" not in text and "private note of A" not in text, url

    r = client.request("DELETE", f"{V}/privacy/data", json={"confirm": "DELETE"}, headers=hb)
    assert r.status_code == 200
    with client.testing_session() as db:
        assert db.get(PalmReading, palm_id) is not None
        assert db.get(ChatSession, chat_id) is not None
        assert db.get(Notification, note_id) is not None


def test_bad_tokens_are_rejected(client):
    uid, _ = make_user(client, "tok@example.com")
    me = f"{V}/auth/me"
    assert client.get(me, headers={"Authorization": f"Bearer {token(uid)}"}).status_code == 200
    assert client.get(me, headers={"Authorization": f"Bearer {token(uid, key='x' * 40)}"}).status_code == 401
    assert client.get(me, headers={"Authorization": f"Bearer {token(uid, exp=-60)}"}).status_code == 401
    assert client.get(me, headers={"Authorization": f"Bearer {token(uid, kind='refresh')}"}).status_code == 401
    assert client.get(me, headers={"Authorization": "Basic abc"}).status_code == 401
    # a signed token that claims role=admin does not make a normal user admin: the role comes from the database
    assert client.get(f"{V}/admin/ping", headers={"Authorization": f"Bearer {token(uid, role='admin')}"}).status_code == 403


def test_deactivated_user_token_stops_working(client):
    uid, h = make_user(client, "off@example.com")
    assert client.get(f"{V}/auth/me", headers=h).status_code == 200
    with client.testing_session() as db:
        db.get(User, uid).is_active = False
        db.commit()
    assert client.get(f"{V}/auth/me", headers=h).status_code == 401


def test_login_is_rate_limited(client):
    auth_limiter.reset()
    seen = set()
    for _ in range(200):
        code = client.post(f"{V}/auth/login", json={"email": "nobody@example.com", "password": "wrongpass1"}).status_code
        seen.add(code)
        if code == 429:
            break
    assert 429 in seen


def test_refresh_cookie_flags_and_no_hash_leak(client):
    r = client.post(f"{V}/auth/register", json={"full_name": "Cookie User", "email": "cookie@example.com", "password": PW})
    cookie = r.headers.get("set-cookie", "").lower()
    assert "httponly" in cookie and "samesite=lax" in cookie and "path=/api/v1/auth" in cookie
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    me = client.get(f"{V}/auth/me", headers=h).text.lower()
    assert "password" not in me and "argon2" not in me


def test_oversized_palm_uploads_rejected(client):
    big = b"0" * (9 * 1024 * 1024 + 4096)
    r = client.post(f"{V}/palm/analyze", files={"file": ("a.jpg", big, "image/jpeg")}, data={"hand_side": "right"})
    assert r.status_code == 413
    _, h = make_user(client, "big@example.com")
    r = client.post(f"{V}/palm/detect", headers=h, files={"file": ("a.jpg", big, "image/jpeg")}, data={"hand_side": "right", "mode": "fast"})
    assert 400 <= r.status_code < 500 or r.status_code == 503, r.status_code


def test_security_headers_present(client):
    r = client.get("/health")
    assert r.headers.get("x-content-type-options") == "nosniff"
    assert r.headers.get("x-frame-options") == "DENY"
    assert r.headers.get("referrer-policy") == "no-referrer"
    assert client.get(f"{V}/auth/me").headers.get("cache-control") == "no-store"


def test_cors_only_allows_configured_origins(client):
    bad = client.options(f"{V}/auth/login", headers={"Origin": "http://evil.example", "Access-Control-Request-Method": "POST"})
    assert "access-control-allow-origin" not in bad.headers
    good_origin = settings.origins_list[0]
    good = client.options(f"{V}/auth/login", headers={"Origin": good_origin, "Access-Control-Request-Method": "POST"})
    assert good.headers.get("access-control-allow-origin") == good_origin


def test_production_refuses_unsafe_settings():
    with pytest.raises(RuntimeError):
        check_production_settings(Settings(_env_file=None, environment="production"))
    with pytest.raises(RuntimeError):
        check_production_settings(Settings(_env_file=None, environment="production", secret_key="x" * 40, cookie_secure=False))
    check_production_settings(Settings(_env_file=None, environment="production", secret_key="x" * 40, cookie_secure=True))
    check_production_settings(Settings(_env_file=None, environment="development"))


def test_gitignore_protects_secrets_and_photos():
    from pathlib import Path
    gi = Path(__file__).resolve().parents[3] / ".gitignore"
    lines = {line.strip() for line in gi.read_text(encoding="utf-8").splitlines()}
    assert ".env" in lines
    assert "*.db" in lines
    assert "test_palms/" in lines