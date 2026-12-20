import io

import numpy as np
import pytest
from PIL import Image

from app.api.palm_deps import get_hand_detector
from app.main import app
from app.services.palm.errors import PalmError
from app.services.palm.reading import classify

HAND = [
    (0.50, 0.90),
    (0.42, 0.82), (0.36, 0.74), (0.32, 0.68), (0.28, 0.62),
    (0.42, 0.62), (0.40, 0.52), (0.39, 0.45), (0.38, 0.39),
    (0.50, 0.58), (0.50, 0.46), (0.50, 0.38), (0.50, 0.31),
    (0.58, 0.61), (0.60, 0.51), (0.61, 0.44), (0.62, 0.38),
    (0.65, 0.66), (0.68, 0.58), (0.70, 0.52), (0.71, 0.47),
]


class FakeDetector:
    def __init__(self, hands, error=None) -> None:
        self.hands = hands
        self.error = error

    def detect(self, rgb):
        if self.error:
            raise self.error
        return self.hands


def use(hands=None, error=None) -> None:
    app.dependency_overrides[get_hand_detector] = lambda: FakeDetector([HAND] if hands is None else hands, error)


def changed(index: int, point: tuple[float, float]) -> list:
    pts = list(HAND)
    pts[index] = point
    return pts


def noise(size=(640, 640), low=0, high=256) -> np.ndarray:
    return np.random.default_rng(1).integers(low, high, (size[1], size[0], 3), dtype=np.uint8)


def encode(arr: np.ndarray, fmt: str = "PNG") -> bytes:
    img = Image.fromarray(arr)
    if fmt == "GIF":
        img = img.convert("P")
    buf = io.BytesIO()
    img.save(buf, fmt)
    return buf.getvalue()


def token(client, email: str = "palm@example.com") -> dict:
    res = client.post("/api/v1/auth/register", json={"full_name": "Palm Tester", "email": email, "password": "Passw0rd123"})
    assert res.status_code == 201
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def analyze(client, headers, data: bytes, side: str = "right", name: str = "hand.png", ctype: str = "image/png"):
    return client.post("/api/v1/palm/analyze", files={"file": (name, data, ctype)}, data={"hand_side": side}, headers=headers)


@pytest.mark.parametrize(
    "palm,finger,expected",
    [(1.3, 0.7, "earth"), (1.3, 0.9, "air"), (1.6, 0.7, "fire"), (1.6, 0.9, "water")],
)
def test_classify_four_elements(palm, finger, expected) -> None:
    assert classify(palm, finger)[2] == expected


def test_requires_login(client) -> None:
    use()
    res = client.post("/api/v1/palm/analyze", files={"file": ("h.png", encode(noise()), "image/png")}, data={"hand_side": "left"})
    assert res.status_code == 401
    assert client.get("/api/v1/palm/readings").status_code == 401


def test_analyze_ok_and_saved(client) -> None:
    use()
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 201
    body = res.json()
    r = body["result"]
    assert body["hand_side"] == "right"
    assert r["element"]["key"] == "air"
    assert r["image_stored"] is False
    assert r["features"]["palm_ratio"] == pytest.approx(1.37, abs=0.01)
    assert r["features"]["finger_ratio"] == pytest.approx(0.844, abs=0.01)
    assert "entertainment" in r["disclaimer"]
    listed = client.get("/api/v1/palm/readings", headers=h).json()
    assert len(listed) == 1 and listed[0]["id"] == body["id"]


def test_jpeg_and_webp_accepted(client) -> None:
    use()
    h = token(client)
    assert analyze(client, h, encode(noise(), "JPEG"), name="h.jpg", ctype="image/jpeg").status_code == 201
    assert analyze(client, h, encode(noise(), "WEBP"), name="h.webp", ctype="image/webp").status_code == 201


def test_bad_hand_side(client) -> None:
    use()
    h = token(client)
    assert analyze(client, h, encode(noise()), side="up").status_code == 422


def test_not_an_image(client) -> None:
    use()
    h = token(client)
    res = analyze(client, h, b"hello, this is not an image at all")
    assert res.status_code == 422
    assert "not a valid image" in res.json()["detail"]


def test_gif_rejected(client) -> None:
    use()
    h = token(client)
    assert analyze(client, h, encode(noise(), "GIF"), name="h.gif", ctype="image/gif").status_code == 415


def test_too_small_image(client) -> None:
    use()
    h = token(client)
    res = analyze(client, h, encode(noise((200, 200))))
    assert res.status_code == 422 and "too small" in res.json()["detail"]


@pytest.mark.parametrize("size", [8_500_000, 10 * 1024 * 1024])
def test_too_large_upload(client, size) -> None:
    use()
    h = token(client)
    res = analyze(client, h, b"0" * size)
    assert res.status_code == 413
    assert "too large" in res.json()["detail"]


def test_dark_photo_rejected(client) -> None:
    use()
    h = token(client)
    res = analyze(client, h, encode(noise(low=0, high=20)))
    assert res.status_code == 422 and "too dark" in res.json()["detail"]


def test_blurry_photo_rejected(client) -> None:
    use()
    h = token(client)
    res = analyze(client, h, encode(np.full((640, 640, 3), 128, dtype=np.uint8)))
    assert res.status_code == 422 and "blurry" in res.json()["detail"]


def test_no_hand(client) -> None:
    use(hands=[])
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 422 and "No hand" in res.json()["detail"]


def test_two_hands(client) -> None:
    use(hands=[HAND, HAND])
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 422 and "only one hand" in res.json()["detail"]


def test_closed_hand(client) -> None:
    use(hands=[changed(8, (0.41, 0.70))])
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 422 and "Open your hand" in res.json()["detail"]


def test_hand_too_small(client) -> None:
    use(hands=[[(0.5 + (x - 0.5) * 0.3, 0.5 + (y - 0.5) * 0.3) for x, y in HAND]])
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 422 and "too small" in res.json()["detail"]


def test_hand_cut_off(client) -> None:
    use(hands=[changed(8, (0.38, -0.2))])
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 422 and "edge" in res.json()["detail"]


def test_model_missing_gives_503(client) -> None:
    use(error=PalmError("Palm analysis is not set up yet.", 503))
    h = token(client)
    assert analyze(client, h, encode(noise())).status_code == 503


def test_detector_crash_gives_503_without_leaking_details(client) -> None:
    use(error=RuntimeError("secret internal boom"))
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 503
    assert "boom" not in res.json()["detail"]


def test_other_user_cannot_see_or_delete(client) -> None:
    use()
    h1 = token(client, "one@example.com")
    h2 = token(client, "two@example.com")
    rid = analyze(client, h1, encode(noise())).json()["id"]
    assert client.get(f"/api/v1/palm/readings/{rid}", headers=h2).status_code == 404
    assert client.delete(f"/api/v1/palm/readings/{rid}", headers=h2).status_code == 404
    assert client.get("/api/v1/palm/readings", headers=h2).json() == []
    assert client.delete(f"/api/v1/palm/readings/{rid}", headers=h1).status_code == 204
    assert client.get(f"/api/v1/palm/readings/{rid}", headers=h1).status_code == 404


def test_daily_limit(client) -> None:
    use()
    h = token(client)
    data = encode(noise())
    for _ in range(20):
        assert analyze(client, h, data).status_code == 201
    assert analyze(client, h, data).status_code == 429