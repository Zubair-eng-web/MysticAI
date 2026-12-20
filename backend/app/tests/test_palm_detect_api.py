from types import SimpleNamespace

import pytest

from app.api.deps import get_current_user
from app.api.palm_deps import get_hand_detector
from app.main import app
from app.services.palm.throttle import FAST_THROTTLE, FULL_THROTTLE
from app.tests.test_palm_detection import LM, PALM_PNG, FakeDetector

URL = "/api/v1/palm/detect"


@pytest.fixture(autouse=True)
def fresh_throttle():
    FAST_THROTTLE.reset()
    FULL_THROTTLE.reset()
    yield
    FAST_THROTTLE.reset()
    FULL_THROTTLE.reset()


def login(hands=None) -> None:
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id="user-1")
    app.dependency_overrides[get_hand_detector] = lambda: FakeDetector([LM] if hands is None else hands)


def post(client, data=None, content=PALM_PNG, name="palm.png", ctype="image/png"):
    return client.post(URL, files={"file": (name, content, ctype)}, data=data or {})


def test_login_is_required(client):
    app.dependency_overrides[get_hand_detector] = lambda: FakeDetector([LM])
    r = post(client)
    assert r.status_code in (401, 403)


def test_fast_mode(client):
    login()
    r = post(client, {"mode": "fast", "include_image": "false"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["hand_detected"] is True and body["analysis_ready"] is True
    assert len(body["hand"]["landmarks"]) == 21
    assert body["lines"] == [] and body["annotated_image"] is None


def test_full_mode_with_annotated_image(client):
    login()
    r = post(client, {"mode": "full"})
    assert r.status_code == 200, r.text
    body = r.json()
    assert [x["key"] for x in body["lines"]] == ["heart", "head", "life", "fate"]
    assert body["annotated_image"].startswith("data:image/jpeg;base64,")
    assert body["interpretation"]["image_stored"] is False
    assert body["legend"] and body["disclaimer"]
    assert body["saved_reading_id"] is None


def test_no_hand_returns_guidance(client):
    login(hands=[])
    r = post(client, {"mode": "full"})
    assert r.status_code == 200
    body = r.json()
    assert body["hand_detected"] is False and body["guidance"]


def test_bad_inputs(client):
    login()
    assert post(client, {"mode": "slow"}).status_code == 422
    assert post(client, {"hand_side": "middle"}).status_code == 422
    assert post(client, {"mode": "fast", "save": "true"}).status_code == 422
    assert post(client, content=b"not an image", name="x.png").status_code == 422


def test_nothing_is_saved_without_save_flag(client):
    login()
    assert post(client, {"mode": "full"}).status_code == 200
    assert client.get("/api/v1/palm/readings").json() == []


def test_save_stores_reading(client):
    login()
    r = post(client, {"mode": "full", "save": "true", "hand_side": "left"})
    assert r.status_code == 200, r.text
    rid = r.json()["saved_reading_id"]
    assert rid
    rows = client.get("/api/v1/palm/readings").json()
    assert len(rows) == 1 and rows[0]["id"] == rid and rows[0]["hand_side"] == "left"


def test_save_refused_when_no_hand(client):
    login(hands=[])
    r = post(client, {"mode": "full", "save": "true"})
    assert r.status_code == 422
    assert client.get("/api/v1/palm/readings").json() == []


def test_rate_limit(client, monkeypatch):
    login()
    monkeypatch.setattr(FULL_THROTTLE, "limit", 1)
    assert post(client, {"mode": "full", "include_image": "false"}).status_code == 200
    assert post(client, {"mode": "full", "include_image": "false"}).status_code == 429
    assert post(client, {"mode": "fast", "include_image": "false"}).status_code == 200