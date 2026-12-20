"""Palm detection for visual overlays (Phase 10C-2).

All coordinates are normalized (0 to 1, origin top-left), so overlays line up at any resolution.
Hand landmarks come from MediaPipe. Palm lines come from a separate crease pipeline (lines.py): the palm is warped
to a fixed canvas, dark ridges are found, thinned and traced as a polyline per zone, then mapped back to the image.
A line is reported only when it is long, continuous and dark enough compared to its surroundings.
Line "confidence" is an evidence score (coverage, contrast, ridge strength, continuity). It is not a statistical probability.
The photo is processed in memory and never stored.
"""
import logging
import math
from dataclasses import dataclass

import cv2
import numpy as np

from app.services.palm.detector import HandDetector, Landmarks
from app.services.palm.errors import PalmError
from app.services.palm.features import measure_hand
from app.services.palm.lines import CANVAS, ZONES, LineMap, extract_lines, summarize
from app.services.palm.quality import check_quality
from app.services.palm.reading import LINES, UNCERTAIN_TEXT, build_result
from app.services.palm.render import HAND_COLOR, PALM_COLOR, render_annotated
from app.services.palm.validation import load_image

logger = logging.getLogger("mysticai.palm")

LINE_COLORS = {"heart": "#EC4899", "head": "#0EA5E9", "life": "#10B981", "fate": "#F59E0B"}
TITLES = {"heart": "Heart Line", "head": "Head Line", "life": "Life Line", "fate": "Fate Line"}
FATE_ZONE = (0.40, 0.88, 0.52, 0.78)  # y0, y1, x0, x1 (canvas fractions), runs from the wrist up the middle of the palm
TRACE_ZONES = {**ZONES, "fate": FATE_ZONE}
VERTICAL = {"life", "fate"}
PALM_POINTS = [0, 1, 5, 9, 13, 17]
MIN_DEPTH = 8.0  # a line must be at least this much darker (0-255) than the skin next to it

NOT_FOUND = {
    "heart": "No reliable heart line was found in this image.",
    "head": "No reliable head line was found in this image.",
    "life": "No reliable life line was found in this image.",
    "fate": "No clear fate line was found. Many palms do not have one.",
}
LEGEND = [
    {"key": "hand", "label": "Hand box", "color": HAND_COLOR},
    {"key": "palm", "label": "Palm region", "color": PALM_COLOR},
    {"key": "landmarks", "label": "Hand landmarks", "color": "#FFFFFF"},
    {"key": "heart", "label": TITLES["heart"], "color": LINE_COLORS["heart"]},
    {"key": "head", "label": TITLES["head"], "color": LINE_COLORS["head"]},
    {"key": "life", "label": TITLES["life"], "color": LINE_COLORS["life"]},
    {"key": "fate", "label": TITLES["fate"], "color": LINE_COLORS["fate"]},
]
DETECT_DISCLAIMER = (
    "Detection shows what the computer vision found in this image. Palmistry interpretations are traditional "
    "symbolism for entertainment and self-reflection only. They are not scientifically validated."
)


def _clamp(v: float) -> float:
    return min(1.0, max(0.0, float(v)))


def _pt(p: tuple[float, float]) -> dict:
    return {"x": round(_clamp(p[0]), 4), "y": round(_clamp(p[1]), 4)}


def _box(points: list[tuple[float, float]], pad: float) -> dict:
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    x0, x1 = _clamp(min(xs) - pad), _clamp(max(xs) + pad)
    y0, y1 = _clamp(min(ys) - pad), _clamp(max(ys) + pad)
    return {"x": round(x0, 4), "y": round(y0, 4), "w": round(x1 - x0, 4), "h": round(y1 - y0, 4)}


def _orientation(lm: Landmarks, width: int, height: int) -> dict:
    dx = (lm[9][0] - lm[0][0]) * width
    dy = (lm[9][1] - lm[0][1]) * height
    angle = math.degrees(math.atan2(dx, -dy))  # 0 = fingers up, positive = clockwise
    a = abs(angle)
    if a <= 45:
        direction = "up"
    elif a >= 135:
        direction = "down"
    else:
        direction = "right" if angle > 0 else "left"
    return {"direction": f"fingers_{direction}", "angle_deg": round(angle, 1)}


def _hand_info(lm: Landmarks, width: int, height: int) -> dict:
    pts = [(_clamp(x), _clamp(y)) for x, y in lm]
    hull = cv2.convexHull(np.array([pts[i] for i in PALM_POINTS], np.float32)).reshape(-1, 2)
    palm = [(float(x), float(y)) for x, y in hull]
    return {
        "box": _box(pts, 0.04),
        "palm_box": _box(palm, 0.0),
        "palm_polygon": [_pt(p) for p in palm],
        "landmarks": [_pt(p) for p in pts],
        "orientation": _orientation(lm, width, height),
        # The hand model used here does not give a detection score, so none is shown instead of inventing one.
        "confidence": None,
    }


def _area(lm: Landmarks) -> float:
    xs = [p[0] for p in lm]
    ys = [p[1] for p in lm]
    return (max(xs) - min(xs)) * (max(ys) - min(ys))


@dataclass(frozen=True)
class _Trace:
    points: list[tuple[float, float]]  # canvas pixels
    span: float
    continuity: float
    strength: float
    depth: float
    component: np.ndarray  # bool mask on the canvas (used to keep other zones from reusing this line)


def _skeleton(binary: np.ndarray) -> np.ndarray:
    ximgproc = getattr(cv2, "ximgproc", None)
    if ximgproc is not None:
        return ximgproc.thinning(binary * 255) > 0
    return binary > 0


def _trace_zone(key: str, lm: LineMap, used: np.ndarray, gray: np.ndarray) -> _Trace | None:
    y0, y1, x0, x1 = TRACE_ZONES[key]
    ys, ye, xs, xe = int(y0 * CANVAS), int(y1 * CANVAS), int(x0 * CANVAS), int(x1 * CANVAS)
    free = (lm.lines[ys:ye, xs:xe] > 0) & (lm.mask[ys:ye, xs:xe] > 0) & ~used[ys:ye, xs:xe]
    if int(free.sum()) < 30:
        return None
    skel = _skeleton(free.astype(np.uint8))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(skel.astype(np.uint8), connectivity=8)
    vertical = key in VERTICAL
    zone_len = (ye - ys) if vertical else (xe - xs)
    best, best_len = 0, 0
    for i in range(1, count):
        length = int(stats[i, cv2.CC_STAT_HEIGHT if vertical else cv2.CC_STAT_WIDTH])
        if length > best_len:
            best, best_len = i, length
    if best == 0 or best_len < 0.2 * zone_len:
        return None
    comp = labels == best
    yy, xx = np.nonzero(comp)
    coord, other = (yy, xx) if vertical else (xx, yy)
    order = np.unique(coord)
    vals = np.array([other[coord == c].mean() for c in order], dtype=np.float32)
    dense = np.arange(int(order.min()), int(order.max()) + 1)
    vals = np.interp(dense, order, vals)
    window = 9
    padded = np.pad(vals, (window // 2, window // 2), mode="edge")
    smooth = np.convolve(padded, np.ones(window, dtype=np.float32) / window, mode="valid")
    idx = np.unique(np.linspace(0, len(dense) - 1, min(24, len(dense))).astype(int))
    if vertical:
        points = [(float(smooth[i] + xs), float(dense[i] + ys)) for i in idx]
    else:
        points = [(float(dense[i] + xs), float(smooth[i] + ys)) for i in idx]

    full = np.zeros((CANVAS, CANVAS), np.uint8)
    full[ys:ye, xs:xe][comp] = 1
    if lm.ridge is not None and lm.ridge_ref > 0:
        strength = float(min(1.0, lm.ridge[ys:ye, xs:xe][comp].mean() / lm.ridge_ref))
    else:
        strength = 0.5
    line_mean = float(gray[full > 0].mean())
    big = cv2.dilate(full, np.ones((21, 21), np.uint8)) > 0
    small = cv2.dilate(full, np.ones((11, 11), np.uint8)) > 0
    band = big & ~small & (lm.mask > 0)
    depth = float(gray[band].mean() - line_mean) if int(band.sum()) >= 20 else 0.0
    component = cv2.dilate(full, np.ones((15, 15), np.uint8)) > 0
    return _Trace(
        points=points,
        span=len(dense) / zone_len,
        continuity=len(order) / len(dense),
        strength=strength,
        depth=depth,
        component=component,
    )


def _status(key: str, conf: float, span: float, depth: float) -> str:
    if depth < MIN_DEPTH:
        return "unclear"
    if key == "fate":
        return "clear" if conf >= 0.75 and span >= 0.6 else "unclear"
    if conf >= 0.55 and span >= 0.55:
        return "clear"
    if conf >= 0.35 and span >= 0.35:
        return "faint"
    return "unclear"


def _to_image(points: list[tuple[float, float]], inv: np.ndarray, width: int, height: int) -> list[dict]:
    arr = np.array(points, np.float32).reshape(-1, 1, 2)
    out = cv2.transform(arr, inv).reshape(-1, 2)
    return [_pt((float(x) / width, float(y) / height)) for x, y in out]


def _unavailable(note: str) -> list[dict]:
    return [
        {"key": k, "title": TITLES[k], "status": "unavailable", "confidence": None, "polyline": [], "color": LINE_COLORS[k], "note": note}
        for k in TRACE_ZONES
    ]


def _detect_lines(lm: LineMap, width: int, height: int) -> list[dict]:
    gray = cv2.GaussianBlur(cv2.cvtColor(lm.canvas, cv2.COLOR_RGB2GRAY), (3, 3), 0).astype(np.float32)
    inv = cv2.invertAffineTransform(lm.matrix) if lm.matrix is not None else None
    used = np.zeros((CANVAS, CANVAS), bool)
    items: list[dict] = []
    for key in TRACE_ZONES:
        item = {
            "key": key, "title": TITLES[key], "status": "unclear", "confidence": None,
            "polyline": [], "color": LINE_COLORS[key], "note": NOT_FOUND[key],
        }
        trace = _trace_zone(key, lm, used, gray) if inv is not None else None
        if trace is not None:
            conf = (
                0.40 * min(1.0, trace.span / 0.8)
                + 0.25 * min(1.0, trace.depth / 30.0)
                + 0.20 * trace.strength
                + 0.15 * trace.continuity
            )
            status = _status(key, conf, trace.span, trace.depth)
            if trace.span >= 0.35 and trace.depth >= MIN_DEPTH:
                used |= trace.component
            if status != "unclear":
                item["status"] = status
                item["confidence"] = round(float(conf), 2)
                item["polyline"] = _to_image(trace.points, inv, width, height)
                item["note"] = "Detected with good visibility." if status == "clear" else "Detected, but faint. Treat the position as approximate."
        items.append(item)
    return items


FATE_CONFIRM_CUTOFFS = (90, 80)  # the normal ridge cutoff is 85 (lines.py KEEP_PERCENTILE)


def _confirm_fate(items: list[dict], rgb: np.ndarray, hand: Landmarks, width: int, height: int) -> None:
    """Show a fate line only if it stays "clear" when the ridge cutoff moves a little.

    Found by the Phase 13 audit: the same hand gave no fate line upright and a clear one when rotated.
    A real line does not depend on small threshold changes, so an unstable candidate is reported as unclear.
    The check runs only when a fate line was found, so other lines and speed are not affected.
    """
    fate = next((i for i in items if i["key"] == "fate"), None)
    if fate is None or fate["status"] != "clear":
        return
    stable = True
    try:
        for cutoff in FATE_CONFIRM_CUTOFFS:
            other = _detect_lines(extract_lines(rgb, hand, percentile=cutoff), width, height)
            if next((i["status"] for i in other if i["key"] == "fate"), "unclear") != "clear":
                stable = False
                break
    except Exception:
        logger.exception("Fate line stability check failed")
        stable = False
    if not stable:
        fate["status"] = "unclear"
        fate["confidence"] = None
        fate["polyline"] = []
        fate["note"] = "A possible fate line was not stable across settings, so it is reported as unclear."


def _quality_guidance(issues: list[str]) -> str:
    return "The image is " + " and ".join(issues) + ". Use bright, even light and hold the camera steady."


def detect_palm(data: bytes, detector: HandDetector, mode: str = "full", with_image: bool = True) -> dict:
    """Detect hand, landmarks and palm lines. mode "fast" = hand only (live frames), "full" = lines and report too."""
    rgb = load_image(data)
    height, width = rgb.shape[:2]
    quality = check_quality(rgb)
    out: dict = {
        "mode": mode,
        "hand_detected": False,
        "hands_found": 0,
        "analysis_ready": False,
        "guidance": "",
        "image": {"width": width, "height": height},
        "hand": None,
        "quality": {"brightness": quality.brightness, "sharpness": quality.sharpness, "issues": list(quality.issues)},
        "features": None,
        "lines": [],
        "observations": [],
        "interpretation": None,
        "annotated_image": None,
        "saved_reading_id": None,
        "legend": LEGEND,
        "disclaimer": DETECT_DISCLAIMER,
    }
    try:
        hands = detector.detect(rgb)
    except PalmError:
        raise
    except Exception:
        logger.exception("Hand detection failed")
        raise PalmError("Hand detection is not available right now. Please try again later.", 503) from None

    out["hands_found"] = len(hands)
    if not hands:
        out["guidance"] = "No hand found. Show your open palm facing the camera, fully inside the picture."
        return out

    hand = max(hands, key=_area)
    out["hand_detected"] = True
    out["hand"] = _hand_info(hand, width, height)

    ready, guidance = True, ""
    if len(hands) > 1:
        ready, guidance = False, "Please show only one hand."
    features = None
    try:
        features = measure_hand(hand, width, height)
    except PalmError as e:
        if ready:
            ready, guidance = False, e.message
    if ready and quality.issues:
        ready, guidance = False, _quality_guidance(quality.issues)
    out["analysis_ready"] = ready
    out["guidance"] = guidance
    if features is not None:
        out["features"] = {"palm_ratio": features.palm_ratio, "finger_ratio": features.finger_ratio, "hand_size": features.hand_size}

    summary = None
    if mode == "full":
        if not ready:
            out["lines"] = _unavailable(guidance or "Line analysis needs a clear, single, open palm.")
        else:
            try:
                lm = extract_lines(rgb, hand)
                summary = summarize(lm.lines, lm.mask)
                out["lines"] = _detect_lines(lm, width, height)
                _confirm_fate(out["lines"], rgb, hand, width, height)
            except PalmError as e:
                out["lines"] = _unavailable(e.message)
            except Exception:
                logger.exception("Palm line detection failed")
                out["lines"] = _unavailable("Line analysis was not possible for this image.")
        if ready and features is not None:
            result = build_result(features, quality, summary)
            by_key = {item["key"]: item for item in out["lines"]}
            status_map = {"clear": "clear", "faint": "faint"}
            for entry in result["lines"]:
                item = by_key.get(entry["key"])
                if item is None:
                    continue
                st = status_map.get(item["status"], "uncertain")
                entry["status"] = st
                entry["text"] = LINES[entry["key"]][1].get(st, UNCERTAIN_TEXT)
            out["interpretation"] = result

    obs = [
        "One hand detected with 21 landmarks." if len(hands) == 1 else f"{len(hands)} hands detected, the largest one is shown.",
        f"Hand orientation: {out['hand']['orientation']['direction'].replace('_', ' ')} (tilt {out['hand']['orientation']['angle_deg']} degrees).",
    ]
    if features is not None:
        obs.append(f"Palm length is {round(features.hand_size * 100)}% of the shorter image side. Palm length to width ratio: {features.palm_ratio}.")
    for item in out["lines"]:
        if item["status"] in ("clear", "faint"):
            obs.append(f"{item['title']}: {item['status']}, confidence {round(item['confidence'] * 100)}%.")
        elif item["status"] == "unclear":
            obs.append(f"{item['title']}: not reliably detected.")
    out["observations"] = obs

    if with_image:
        out["annotated_image"] = render_annotated(rgb, out["hand"], out["lines"]) or None
    return out