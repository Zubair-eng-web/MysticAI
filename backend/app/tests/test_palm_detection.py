import base64
import io
import math

import cv2
import numpy as np
import pytest
from PIL import Image

from app.services.palm.detection import detect_palm
from app.services.palm.errors import PalmError
from app.services.palm.lines import CANVAS, LANDMARK_DST
from app.services.palm.throttle import Throttle

SIZE = 640
# Open hand, fingers up, normalized landmarks (wrist, thumb, index, middle, ring, pinky).
LM = [
    (0.50, 0.85),
    (0.40, 0.78), (0.33, 0.70), (0.28, 0.62), (0.24, 0.55),
    (0.40, 0.55), (0.38, 0.45), (0.37, 0.38), (0.36, 0.31),
    (0.49, 0.52), (0.49, 0.41), (0.49, 0.33), (0.49, 0.25),
    (0.58, 0.54), (0.60, 0.44), (0.61, 0.37), (0.62, 0.30),
    (0.66, 0.58), (0.69, 0.50), (0.70, 0.45), (0.71, 0.40),
]
SKIN = (205, 160, 130)
LINE_COLOR = (110, 60, 50)
BG = (90, 95, 100)
# Lines drawn on the canvas (fractions), inside the palm area.
HEART = [(0.34, 0.36), (0.45, 0.355), (0.57, 0.35), (0.70, 0.355), (0.80, 0.37)]
HEAD = [(0.35, 0.48), (0.45, 0.49), (0.55, 0.50), (0.65, 0.52), (0.74, 0.54)]
LIFE = [(0.54, 0.62), (0.47, 0.70), (0.47, 0.77), (0.55, 0.84), (0.60, 0.88)]


class FakeDetector:
    def __init__(self, hands):
        self.hands = hands

    def detect(self, rgb):
        return self.hands


def make_palm(draw_lines: bool, seed: int = 1):
    """Draw lines on the palm canvas, then warp the canvas into a photo-like image with noise."""
    rng = np.random.default_rng(seed)
    canvas = np.full((CANVAS, CANVAS, 3), SKIN, np.uint8)
    if draw_lines:
        for pts in (HEART, HEAD, LIFE):
            arr = np.array([(x * CANVAS, y * CANVAS) for x, y in pts], np.int32).reshape(-1, 1, 2)
            cv2.polylines(canvas, [arr], False, LINE_COLOR, 6, cv2.LINE_AA)
    src = np.float32([[LM[i][0] * SIZE, LM[i][1] * SIZE] for i in (5, 17, 0)])
    dst = np.float32([[LANDMARK_DST[i][0] * CANVAS, LANDMARK_DST[i][1] * CANVAS] for i in (5, 17, 0)])
    minv = cv2.invertAffineTransform(cv2.getAffineTransform(src, dst))
    img = cv2.warpAffine(canvas, minv, (SIZE, SIZE), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=BG)
    img = np.clip(img.astype(np.float32) + rng.normal(0, 3, img.shape), 0, 255).astype(np.uint8)
    return img, minv


def to_png(arr: np.ndarray) -> bytes:
    buf = io.BytesIO()
    Image.fromarray(arr).save(buf, "PNG")
    return buf.getvalue()


PALM_ARR, MINV = make_palm(True)
PALM_PNG = to_png(PALM_ARR)
BLANK_PNG = to_png(make_palm(False, seed=2)[0])


def test_fast_mode_returns_hand_only():
    out = detect_palm(PALM_PNG, FakeDetector([LM]), mode="fast", with_image=False)
    assert out["hand_detected"] and out["hands_found"] == 1 and out["analysis_ready"], out["guidance"]
    hand = out["hand"]
    assert len(hand["landmarks"]) == 21
    for k in ("x", "y", "w", "h"):
        assert 0 <= hand["box"][k] <= 1
    assert hand["box"]["x"] + hand["box"]["w"] <= 1.0001
    assert hand["orientation"]["direction"] == "fingers_up"
    assert hand["confidence"] is None
    assert out["lines"] == [] and out["interpretation"] is None and out["annotated_image"] is None


def test_lines_found_and_aligned():
    out = detect_palm(PALM_PNG, FakeDetector([LM]), mode="full", with_image=False)
    assert out["analysis_ready"], out["guidance"]
    by = {x["key"]: x for x in out["lines"]}
    assert set(by) == {"heart", "head", "life", "fate"}
    for key in ("heart", "head", "life"):
        item = by[key]
        assert item["status"] in ("clear", "faint"), (key, item)
        assert len(item["polyline"]) >= 5
        assert 0.35 <= item["confidence"] <= 1.0
        for p in item["polyline"]:
            assert 0 <= p["x"] <= 1 and 0 <= p["y"] <= 1
    assert by["fate"]["status"] == "unclear" and by["fate"]["polyline"] == [] and by["fate"]["confidence"] is None
    expected = cv2.transform(np.float32([[(0.57 * CANVAS, 0.358 * CANVAS)]]), MINV).reshape(2) / SIZE
    pts = by["heart"]["polyline"]
    cx = sum(p["x"] for p in pts) / len(pts)
    cy = sum(p["y"] for p in pts) / len(pts)
    assert math.hypot(cx - expected[0], cy - expected[1]) < 0.05


def test_interpretation_matches_overlay_statuses():
    out = detect_palm(PALM_PNG, FakeDetector([LM]), mode="full", with_image=False)
    by = {x["key"]: x["status"] for x in out["lines"]}
    result = out["interpretation"]
    assert result is not None and result["image_stored"] is False
    for entry in result["lines"]:
        expected = by[entry["key"]] if by[entry["key"]] in ("clear", "faint") else "uncertain"
        assert entry["status"] == expected


def test_blank_palm_reports_no_lines():
    out = detect_palm(BLANK_PNG, FakeDetector([LM]), mode="full", with_image=False)
    assert out["analysis_ready"], out["guidance"]
    for item in out["lines"]:
        assert item["status"] == "unclear", item
        assert item["polyline"] == [] and item["confidence"] is None
    assert all(e["status"] == "uncertain" for e in out["interpretation"]["lines"])


def test_no_hand():
    out = detect_palm(PALM_PNG, FakeDetector([]), mode="full", with_image=True)
    assert out["hand_detected"] is False and out["hand"] is None and out["analysis_ready"] is False
    assert out["guidance"] and out["annotated_image"] is None and out["lines"] == []


def test_two_hands_not_ready():
    other = [(min(0.99, x + 0.05), y) for x, y in LM]
    out = detect_palm(PALM_PNG, FakeDetector([LM, other]), mode="fast", with_image=False)
    assert out["hands_found"] == 2 and out["analysis_ready"] is False
    assert "only one hand" in out["guidance"]


def test_hand_cut_off_gives_guidance_but_keeps_overlay():
    shifted = [(x + 0.5, y) for x, y in LM]
    out = detect_palm(PALM_PNG, FakeDetector([shifted]), mode="full", with_image=False)
    assert out["hand_detected"] and out["analysis_ready"] is False
    assert "cut off" in out["guidance"]
    assert all(0 <= p["x"] <= 1 for p in out["hand"]["landmarks"])
    assert all(item["status"] == "unavailable" for item in out["lines"])


def test_dark_image_blocks_line_analysis():
    rng = np.random.default_rng(3)
    dark = np.clip(rng.normal(15, 3, (SIZE, SIZE, 3)), 0, 255).astype(np.uint8)
    out = detect_palm(to_png(dark), FakeDetector([LM]), mode="full", with_image=False)
    assert out["hand_detected"] and out["analysis_ready"] is False
    assert "too dark" in out["guidance"]
    assert out["interpretation"] is None
    assert all(item["status"] == "unavailable" for item in out["lines"])


def test_orientation_for_rotated_hand():
    rotated = [(1 - y, x) for x, y in LM]  # 90 degrees clockwise
    out = detect_palm(BLANK_PNG, FakeDetector([rotated]), mode="fast", with_image=False)
    assert out["hand"]["orientation"]["direction"] == "fingers_right"


def test_annotated_image_has_overlay():
    out = detect_palm(PALM_PNG, FakeDetector([LM]), mode="full", with_image=True)
    data = out["annotated_image"]
    assert data.startswith("data:image/jpeg;base64,")
    img = Image.open(io.BytesIO(base64.b64decode(data.split(",", 1)[1]))).convert("RGB")
    assert img.size == (SIZE, SIZE)
    arr = np.array(img).astype(int)
    box = out["hand"]["box"]
    x = int(box["x"] * SIZE)
    y = int((box["y"] + box["h"] / 2) * SIZE)
    window = arr[max(0, y - 4): y + 5, max(0, x - 4): x + 5]
    assert np.abs(window - np.array([109, 74, 255])).sum(axis=2).min() < 140
    assert [item["key"] for item in out["legend"]][:3] == ["hand", "palm", "landmarks"]


def test_invalid_image_raises():
    with pytest.raises(PalmError):
        detect_palm(b"not an image", FakeDetector([LM]))


def test_throttle_blocks_after_limit():
    t = Throttle(2, 60.0)
    assert t.allow("u") and t.allow("u") and not t.allow("u")
    assert t.allow("other")
    t.reset()
    assert t.allow("u")