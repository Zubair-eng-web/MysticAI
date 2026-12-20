from app.models.user import User

REG = {"full_name": "Test User", "email": "test@example.com", "password": "Passw0rdOK"}


def register(client, **over):
    return client.post("/api/v1/auth/register", json={**REG, **over})


def test_register_success_and_password_hashed(client):
    r = register(client)
    assert r.status_code == 201
    body = r.json()
    assert body["user"]["email"] == "test@example.com"
    assert body["user"]["role"] == "user"
    assert "password" not in body["user"]
    with client.testing_session() as db:
        user = db.query(User).one()
        assert user.password_hash != REG["password"]
        assert user.password_hash.startswith("$argon2")


def test_register_duplicate_email_rejected(client):
    register(client)
    assert register(client).status_code == 409


def test_register_weak_password_rejected(client):
    assert register(client, password="short").status_code == 422
    assert register(client, password="onlyletters").status_code == 422


def test_register_invalid_email_rejected(client):
    assert register(client, email="not-an-email").status_code == 422


def test_login_success_and_me(client):
    register(client)
    r = client.post("/api/v1/auth/login", json={"email": "test@example.com", "password": REG["password"]})
    assert r.status_code == 200
    token = r.json()["access_token"]
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "test@example.com"


def test_login_wrong_password_and_unknown_user(client):
    register(client)
    assert client.post("/api/v1/auth/login", json={"email": "test@example.com", "password": "wrongpass1"}).status_code == 401
    assert client.post("/api/v1/auth/login", json={"email": "nobody@example.com", "password": "wrongpass1"}).status_code == 401


def test_me_requires_valid_token(client):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer garbage"}).status_code == 401


def test_refresh_rotates_token_and_logout_revokes(client):
    register(client)
    assert client.post("/api/v1/auth/refresh").status_code == 200
    assert client.post("/api/v1/auth/logout").status_code == 204
    assert client.post("/api/v1/auth/refresh").status_code == 401


def test_admin_endpoint_forbidden_for_normal_user(client):
    token = register(client).json()["access_token"]
    h = {"Authorization": f"Bearer {token}"}
    assert client.get("/api/v1/admin/ping", headers=h).status_code == 403
    assert client.get("/api/v1/admin/ping").status_code == 401


def test_admin_endpoint_allowed_for_admin(client):
    token = register(client).json()["access_token"]
    with client.testing_session() as db:
        user = db.query(User).one()
        user.role = "admin"
        db.commit()
    # role is read from the database, not trusted from the old token
    r = client.get("/api/v1/admin/ping", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code == 200


def test_rate_limit_blocks_repeated_attempts(client):
    codes = [client.post("/api/v1/auth/login", json={"email": "a@example.com", "password": "x"}).status_code for _ in range(12)]
    assert 429 in codes
