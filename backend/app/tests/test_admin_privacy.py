import pytest
from fastapi import Depends, HTTPException, Request
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_current_user
from app.database.session import Base, get_db
from app.main import app
from app.models.feedback import Feedback
from app.models.user import User


@pytest.fixture()
def env():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    Factory = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def override_db():
        db = Factory()
        try:
            yield db
        finally:
            db.close()

    def override_user(request: Request, db: Session = Depends(override_db)) -> User:
        uid = request.headers.get("x-test-user", "")
        user = db.get(User, uid)
        if user is None or not user.is_active:
            raise HTTPException(status_code=401, detail="Not authenticated")
        return user

    app.dependency_overrides[get_db] = override_db
    app.dependency_overrides[get_current_user] = override_user
    with Factory() as db:
        db.add_all([
            User(id="admin1", email="admin@test.com", full_name="Admin One", password_hash="x", role="admin"),
            User(id="user1", email="user@test.com", full_name="Normal User", password_hash="x", role="user"),
        ])
        db.commit()
    yield TestClient(app), Factory
    app.dependency_overrides.clear()


ADMIN = {"x-test-user": "admin1"}
USER = {"x-test-user": "user1"}


def test_admin_routes_need_admin(env):
    client, _ = env
    assert client.get("/api/v1/admin/overview").status_code == 401
    assert client.get("/api/v1/admin/overview", headers=USER).status_code == 403
    assert client.get("/api/v1/admin/users", headers=USER).status_code == 403


def test_overview_and_analytics_and_health(env):
    client, _ = env
    data = client.get("/api/v1/admin/overview", headers=ADMIN).json()
    assert data["users"]["total"] == 2
    assert data["users"]["admins"] == 1
    assert data["feedback_new"] == 0
    a = client.get("/api/v1/admin/analytics?days=7", headers=ADMIN).json()
    assert len(a["days"]) == 7
    assert a["totals"]["signups"] == 2
    h = client.get("/api/v1/admin/system-health", headers=ADMIN).json()
    assert any(c["name"] == "Database" and c["ok"] for c in h["checks"])
    assert "AI key" not in str(h).replace("AI key (Gemini)", "")  # key value is never exposed


def test_users_search_and_patch(env):
    client, Factory = env
    found = client.get("/api/v1/admin/users?q=normal", headers=ADMIN).json()
    assert [u["id"] for u in found] == ["user1"]
    r = client.patch("/api/v1/admin/users/user1", json={"is_active": False}, headers=ADMIN)
    assert r.status_code == 200 and r.json()["is_active"] is False
    assert client.get("/api/v1/admin/overview", headers=USER).status_code == 401  # disabled
    r = client.patch("/api/v1/admin/users/admin1", json={"role": "user"}, headers=ADMIN)
    assert r.status_code == 400  # cannot change self
    assert client.patch("/api/v1/admin/users/nope", json={"role": "admin"}, headers=ADMIN).status_code == 404
    assert client.patch("/api/v1/admin/users/user1", json={"role": "boss"}, headers=ADMIN).status_code == 422


def test_feedback_flow(env):
    client, _ = env
    assert client.post("/api/v1/feedback", json={"kind": "bug", "message": "hi"}, headers=USER).status_code == 422
    r = client.post("/api/v1/feedback", json={"kind": "bug", "message": "The page is slow"}, headers=USER)
    assert r.status_code == 201
    fid = r.json()["id"]
    items = client.get("/api/v1/admin/feedback", headers=ADMIN).json()
    assert len(items) == 1 and items[0]["user_email"] == "user@test.com"
    assert client.get("/api/v1/admin/overview", headers=ADMIN).json()["feedback_new"] == 1
    r = client.patch(f"/api/v1/admin/feedback/{fid}", json={"status": "reviewed"}, headers=ADMIN)
    assert r.json()["status"] == "reviewed"
    assert client.get("/api/v1/admin/feedback?status=new", headers=ADMIN).json() == []
    assert client.delete(f"/api/v1/admin/feedback/{fid}", headers=ADMIN).status_code == 204
    assert client.get("/api/v1/admin/feedback", headers=USER).status_code == 403


def test_feedback_daily_limit(env):
    client, _ = env
    for _i in range(10):
        assert client.post("/api/v1/feedback", json={"message": "message number"}, headers=USER).status_code == 201
    assert client.post("/api/v1/feedback", json={"message": "one too many"}, headers=USER).status_code == 429


def test_privacy_export(env):
    client, _ = env
    client.post("/api/v1/feedback", json={"kind": "idea", "message": "Add dark mode please"}, headers=USER)
    r = client.get("/api/v1/privacy/export", headers=USER)
    assert r.status_code == 200
    body = r.json()
    assert body["account"]["email"] == "user@test.com"
    assert "password_hash" not in r.text
    assert len(body["data"]["feedback"]) == 1


def test_privacy_delete_data_keeps_account(env):
    client, Factory = env
    client.post("/api/v1/feedback", json={"message": "Something to delete"}, headers=USER)
    assert client.request("DELETE", "/api/v1/privacy/data", json={"confirm": "no"}, headers=USER).status_code == 400
    r = client.request("DELETE", "/api/v1/privacy/data", json={"confirm": "DELETE"}, headers=USER)
    assert r.status_code == 200
    with Factory() as db:
        assert db.get(User, "user1") is not None
        assert db.scalars(select(Feedback)).all() == []


def test_privacy_delete_account(env):
    client, Factory = env
    client.post("/api/v1/feedback", json={"message": "Bye bye feedback"}, headers=USER)
    assert client.request("DELETE", "/api/v1/privacy/account", json={"confirm": "x"}, headers=USER).status_code == 400
    r = client.request("DELETE", "/api/v1/privacy/account", json={"confirm": "DELETE"}, headers=USER)
    assert r.status_code == 200
    with Factory() as db:
        assert db.get(User, "user1") is None
        assert db.get(User, "admin1") is not None
        assert db.scalars(select(Feedback)).all() == []


def test_last_admin_cannot_delete_account(env):
    client, _ = env
    r = client.request("DELETE", "/api/v1/privacy/account", json={"confirm": "DELETE"}, headers=ADMIN)
    assert r.status_code == 400