import inspect
import math

import numpy as np
import pytest

from app.services.palm import detection as D
from app.services.palm.features import measure_hand
from app.services.palm.lines import extract_lines
from app.services.palm.quality import check_quality


def fate(status, conf=0.8):
    has_line = status != "unclear"
    return {"key": "fate", "title": "Fate Line", "status": status, "confidence": conf if has_line else None,
            "polyline": [{"x": 0.5, "y": 0.5}, {"x": 0.5, "y": 0.6}] if has_line else [], "color": "#F59E0B", "note": "x"}


def patch_neighbours(monkeypatch, statuses):
    seen = []
    queue = list(statuses)

    def fake_extract(rgb, hand, percentile=None):
        seen.append(percentile)
        return object()

    monkeypatch.setattr(D, "extract_lines", fake_extract)
    monkeypatch.setattr(D, "_detect_lines", lambda lm, w, h: [fate(queue.pop(0))])
    return seen


def test_extract_lines_accepts_a_cutoff():
    assert "percentile" in inspect.signature(extract_lines).parameters


def test_stable_fate_line_is_kept(monkeypatch):
    seen = patch_neighbours(monkeypatch, ["clear", "clear"])
    items = [fate("clear")]
    D._confirm_fate(items, None, None, 100, 100)
    assert items[0]["status"] == "clear" and items[0]["polyline"] and items[0]["confidence"] == 0.8
    assert seen == list(D.FATE_CONFIRM_CUTOFFS)


def test_unstable_fate_line_becomes_unclear(monkeypatch):
    patch_neighbours(monkeypatch, ["clear", "unclear"])
    items = [fate("clear")]
    D._confirm_fate(items, None, None, 100, 100)
    assert items[0]["status"] == "unclear" and items[0]["confidence"] is None and items[0]["polyline"] == []


def test_check_stops_at_first_unstable_cutoff(monkeypatch):
    seen = patch_neighbours(monkeypatch, ["faint"])
    items = [fate("clear")]
    D._confirm_fate(items, None, None, 100, 100)
    assert items[0]["status"] == "unclear" and len(seen) == 1


def test_nothing_is_recomputed_without_a_clear_fate_line(monkeypatch):
    seen = patch_neighbours(monkeypatch, [])
    for status in ("unclear", "faint"):
        items = [fate(status)]
        D._confirm_fate(items, None, None, 100, 100)
        assert items[0]["status"] == status
    assert seen == []


def test_error_during_check_hides_the_fate_line(monkeypatch):
    def boom(*a, **k):
        raise RuntimeError("x")

    monkeypatch.setattr(D, "extract_lines", boom)
    items = [fate("clear")]
    D._confirm_fate(items, None, None, 100, 100)
    assert items[0]["status"] == "unclear" and items[0]["polyline"] == []


def test_status_rules():
    assert D._status("fate", 0.76, 0.7, 20.0) == "clear"
    assert D._status("fate", 0.71, 0.5, 20.0) == "unclear"
    assert D._status("fate", 0.9, 0.9, 5.0) == "unclear"
    assert D._status("life", 0.5, 0.4, 20.0) == "faint"
    assert D._status("life", 0.5, 0.3, 20.0) == "unclear"
    assert D._status("heart", 0.8, 0.8, 20.0) == "clear"


def hand():
    wrist = (0.5, 0.9)
    pts = {0: wrist, 1: (0.42, 0.82), 2: (0.33, 0.74), 3: (0.27, 0.68), 4: (0.22, 0.62)}
    for base, (mx, my) in {5: (0.38, 0.55), 9: (0.5, 0.52), 13: (0.6, 0.55), 17: (0.68, 0.6)}.items():
        dx, dy = mx - wrist[0], my - wrist[1]
        n = math.hypot(dx, dy)
        for k, reach in enumerate((0.0, 0.10, 0.16, 0.22)):
            pts[base + k] = (mx + dx / n * reach, my + dy / n * reach)
    return [pts[i] for i in range(21)]


def test_hand_measurements_follow_the_documented_formulas():
    lm = hand()
    w, h = 1200, 800
    f = measure_hand(lm, w, h)
    px = [(x * w, y * h) for x, y in lm]
    length, width, finger = math.dist(px[0], px[9]), math.dist(px[5], px[17]), math.dist(px[9], px[12])
    assert f.palm_ratio == pytest.approx(length / width, abs=0.001)
    assert f.finger_ratio == pytest.approx(finger / length, abs=0.001)
    assert f.hand_size == pytest.approx(length / min(w, h), abs=0.001)


@pytest.mark.parametrize("tf", [
    lambda x, y: (1 - x, y),
    lambda x, y: (1 - y, x),
    lambda x, y: (1 - x, 1 - y),
    lambda x, y: (y, 1 - x),
])
def test_ratios_do_not_depend_on_rotation_or_mirroring(tf):
    base = measure_hand(hand(), 1000, 1000)
    other = measure_hand([tf(x, y) for x, y in hand()], 1000, 1000)
    assert other.palm_ratio == pytest.approx(base.palm_ratio, abs=0.001)
    assert other.finger_ratio == pytest.approx(base.finger_ratio, abs=0.001)
    assert other.hand_size == pytest.approx(base.hand_size, abs=0.001)


def test_quality_gate_flags_dark_bright_and_flat_images():
    dark = check_quality(np.full((300, 300, 3), 10, np.uint8))
    assert "too dark" in dark.issues and "blurry" in dark.issues
    assert "too bright" in check_quality(np.full((300, 300, 3), 250, np.uint8)).issues
    noise = np.random.default_rng(1).integers(0, 255, (300, 300, 3), dtype=np.uint8)
    assert check_quality(noise).issues == []