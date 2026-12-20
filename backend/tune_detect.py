"""Tune palm line detection on a real photo. Run from backend/ with the venv active:

    python tune_detect.py PHOTO_PATH

Prints the numbers behind each line decision and writes palm_tune.png (git-ignored):
left = palm canvas with zones and traced lines, middle = ridge strength, right = candidate line pixels.
"""
import sys

import cv2
import numpy as np

from app.api.palm_deps import get_hand_detector
from app.services.palm import detection as det
from app.services.palm.errors import PalmError
from app.services.palm.lines import CANVAS, extract_lines
from app.services.palm.validation import load_image


def rgb_of(hex_color: str) -> tuple[int, int, int]:
    h = hex_color.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python tune_detect.py PHOTO_PATH")
        return
    with open(sys.argv[1], "rb") as f:
        data = f.read()
    try:
        rgb = load_image(data)
        hands = get_hand_detector().detect(rgb)
        if len(hands) != 1:
            print("Hands found:", len(hands), "(need exactly 1)")
            return
        lm = extract_lines(rgb, hands[0])
    except PalmError as e:
        print("Error:", e.message)
        return
    gray = cv2.GaussianBlur(cv2.cvtColor(lm.canvas, cv2.COLOR_RGB2GRAY), (3, 3), 0).astype(np.float32)
    used = np.zeros((CANVAS, CANVAS), bool)
    left = lm.canvas.copy()
    print(f"ridge_ref={lm.ridge_ref:.4f}  MIN_DEPTH={det.MIN_DEPTH}")
    print(f"{'line':<6} {'span':>5} {'contin':>6} {'strength':>8} {'depth':>6} {'conf':>5}  status")
    for key, (y0, y1, x0, x1) in det.TRACE_ZONES.items():
        color = rgb_of(det.LINE_COLORS[key])
        cv2.rectangle(left, (int(x0 * CANVAS), int(y0 * CANVAS)), (int(x1 * CANVAS), int(y1 * CANVAS)), color, 1)
        tr = det._trace_zone(key, lm, used, gray)
        if tr is None:
            print(f"{key:<6} no candidate (too little line ink or too short)")
            continue
        conf = 0.40 * min(1.0, tr.span / 0.8) + 0.25 * min(1.0, tr.depth / 30.0) + 0.20 * tr.strength + 0.15 * tr.continuity
        status = det._status(key, conf, tr.span, tr.depth)
        print(f"{key:<6} {tr.span:>5.2f} {tr.continuity:>6.2f} {tr.strength:>8.2f} {tr.depth:>6.1f} {conf:>5.2f}  {status}")
        pts = np.array(tr.points, np.int32).reshape(-1, 1, 2)
        cv2.polylines(left, [pts], False, color, 2, cv2.LINE_AA)
        if tr.span >= 0.35 and tr.depth >= det.MIN_DEPTH:
            used |= tr.component
    if lm.ridge is not None:
        ridge = np.clip(lm.ridge / (lm.ridge_ref + 1e-9), 0, 1)
    else:
        ridge = np.zeros((CANVAS, CANVAS), np.float32)
    mid = cv2.cvtColor((ridge * 255).astype(np.uint8), cv2.COLOR_GRAY2RGB)
    right = cv2.cvtColor((lm.lines * 255).astype(np.uint8), cv2.COLOR_GRAY2RGB)
    panel = np.hstack([left, mid, right])
    cv2.imwrite("palm_tune.png", cv2.cvtColor(panel, cv2.COLOR_RGB2BGR))
    print("Saved palm_tune.png")


if __name__ == "__main__":
    main()