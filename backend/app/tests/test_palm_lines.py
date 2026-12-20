import numpy as np
import pytest

from app.services.palm.errors import PalmError
from app.services.palm.lines import CANVAS, LANDMARK_DST, ridge_response, summarize, warp_palm
from app.tests.test_palm import HAND


def test_ridge_finds_dark_line_not_flat_background() -> None:
    gray = np.full((200, 256), 200, dtype=np.uint8)
    gray[99:102, :] = 60
    r = ridge_response(gray)
    assert r[100, 128] > 0
    assert r[40, 128] == 0


def test_warp_places_landmarks_where_expected() -> None:
    rgb = np.zeros((640, 640, 3), dtype=np.uint8)
    canvas, mask, m = warp_palm(rgb, HAND)
    assert canvas.shape == (CANVAS, CANVAS, 3)
    assert int(mask.sum()) > 0
    for idx, (fx, fy) in LANDMARK_DST.items():
        x, y = HAND[idx][0] * 640, HAND[idx][1] * 640
        px, py = m @ np.array([x, y, 1.0])
        assert px == pytest.approx(fx * CANVAS, abs=1.0)
        assert py == pytest.approx(fy * CANVAS, abs=1.0)


def test_degenerate_landmarks_rejected() -> None:
    with pytest.raises(PalmError):
        warp_palm(np.zeros((640, 640, 3), dtype=np.uint8), [(0.5, 0.5)] * 21)


def test_summary_zones() -> None:
    lines = np.zeros((CANVAS, CANVAS), dtype=np.uint8)
    mask = np.full((CANVAS, CANVAS), 255, dtype=np.uint8)
    lines[int(0.35 * CANVAS), int(0.35 * CANVAS):int(0.90 * CANVAS)] = 1
    s = summarize(lines, mask)
    assert s["heart"]["extent"] > 0.8
    assert s["head"]["extent"] == 0
    assert s["life"]["extent"] == 0