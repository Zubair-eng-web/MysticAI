"""Draw the detection result on the image (OpenCV) for the downloadable annotated picture."""
import base64

import cv2
import numpy as np

HAND_COLOR = "#6D4AFF"
PALM_COLOR = "#06B6D4"
FONT = cv2.FONT_HERSHEY_SIMPLEX
CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4), (0, 5), (5, 6), (6, 7), (7, 8), (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16), (13, 17), (17, 18), (18, 19), (19, 20), (0, 17),
]


def _bgr(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    return (int(h[4:6], 16), int(h[2:4], 16), int(h[0:2], 16))


def _label(img: np.ndarray, text: str, x: int, y: int, color: tuple[int, int, int], scale: float) -> None:
    (tw, th), base = cv2.getTextSize(text, FONT, scale, 1)
    hh, ww = img.shape[:2]
    x = int(max(0, min(x, ww - tw - 8)))
    y = int(max(th + base + 4, min(y, hh - 2)))
    cv2.rectangle(img, (x, y - th - base - 4), (x + tw + 8, y), color, -1)
    cv2.putText(img, text, (x + 4, y - base - 1), FONT, scale, (255, 255, 255), 1, cv2.LINE_AA)


def render_annotated(rgb: np.ndarray, hand: dict, lines: list[dict]) -> str:
    """Return a JPEG data URL with the hand box, palm region, landmarks and only the lines that were really detected."""
    img = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    h, w = img.shape[:2]
    t = max(3, round(min(w, h) / 220))
    scale = max(0.5, min(w, h) / 900)

    def px(p: dict) -> tuple[int, int]:
        return (int(p["x"] * w), int(p["y"] * h))

    hand_c, palm_c = _bgr(HAND_COLOR), _bgr(PALM_COLOR)
    poly = np.array([px(p) for p in hand["palm_polygon"]], np.int32).reshape(-1, 1, 2)
    shade = img.copy()
    cv2.fillPoly(shade, [poly], palm_c)
    img = cv2.addWeighted(shade, 0.2, img, 0.8, 0)
    cv2.polylines(img, [poly], True, palm_c, max(2, t - 1), cv2.LINE_AA)

    pts = [px(p) for p in hand["landmarks"]]
    for a, b in CONNECTIONS:
        cv2.line(img, pts[a], pts[b], (255, 255, 255), 1, cv2.LINE_AA)
    for pt in pts:
        cv2.circle(img, pt, max(3, t), hand_c, -1, cv2.LINE_AA)
        cv2.circle(img, pt, max(3, t), (255, 255, 255), 1, cv2.LINE_AA)

    for ln in lines:
        if ln["status"] not in ("clear", "faint") or len(ln["polyline"]) < 2:
            continue
        color = _bgr(ln["color"])
        arr = np.array([px(p) for p in ln["polyline"]], np.int32).reshape(-1, 1, 2)
        cv2.polylines(img, [arr], False, color, t + (1 if ln["status"] == "clear" else 0), cv2.LINE_AA)
        mid = arr[len(arr) // 2][0]
        conf = ln.get("confidence")
        text = ln["title"] + (f" {round(conf * 100)}%" if conf is not None else "")
        _label(img, text, int(mid[0]), int(mid[1]) - 6, color, scale * 0.6)

    b = hand["box"]
    p1 = (int(b["x"] * w), int(b["y"] * h))
    p2 = (int((b["x"] + b["w"]) * w), int((b["y"] + b["h"]) * h))
    cv2.rectangle(img, p1, p2, hand_c, t, cv2.LINE_AA)
    _label(img, "Hand", p1[0], p1[1], hand_c, scale * 0.6)

    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 88])
    if not ok:
        return ""
    return "data:image/jpeg;base64," + base64.b64encode(buf.tobytes()).decode("ascii")