"""Prints the real numbers behind each palm line decision. Run from backend/ with the venv active:

    python tune_lines.py PHOTO_PATH

Writes palm_canvas_debug.png (palm warped to the canvas, ridge lines in red, zones in green/yellow).
"""
import sys

import cv2
import numpy as np

from app.api.palm_deps import get_hand_detector
from app.services.palm import detection as D
from app.services.palm.lines import CANVAS, extract_lines
from app.services.palm.validation import load_image

WIDE_LIFE = (0.55, 0.97, 0.15, 0.70)


def run(lm, zones, label):
    D.TRACE_ZONES = zones
    gray = cv2.GaussianBlur(cv2.cvtColor(lm.canvas, cv2.COLOR_RGB2GRAY), (3, 3), 0).astype(np.float32)
    used = np.zeros((CANVAS, CANVAS), bool)
    print(f"\n--- {label} ---")
    for key in zones:
        t = D._trace_zone(key, lm, used, gray)
        if t is None:
            print(f"{key:<6} NO TRACE (too little ridge ink in the zone, or longest curve < 20% of the zone)")
            continue
        conf = 0.40 * min(1.0, t.span / 0.8) + 0.25 * min(1.0, t.depth / 30.0) + 0.20 * t.strength + 0.15 * t.continuity
        status = D._status(key, conf, t.span, t.depth)
        why = []
        if t.depth < D.MIN_DEPTH:
            why.append(f"depth {t.depth:.1f} < {D.MIN_DEPTH}")
        if t.span < 0.35:
            why.append(f"span {t.span:.2f} < 0.35")
        print(f"{key:<6} status={status:<8} conf={conf:.2f} span={t.span:.2f} depth={t.depth:.1f} strength={t.strength:.2f} continuity={t.continuity:.2f} {' | '.join(why)}")
        if t.span >= 0.35 and t.depth >= D.MIN_DEPTH:
            used |= t.component


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python tune_lines.py PHOTO_PATH")
        return
    rgb = load_image(open(sys.argv[1], "rb").read())
    hands = get_hand_detector().detect(rgb)
    if not hands:
        print("No hand found")
        return
    hand = max(hands, key=D._area)
    lm = extract_lines(rgb, hand)
    original = dict(D.TRACE_ZONES)
    inside = int((lm.mask > 0).sum())
    print(f"palm pixels on canvas: {inside}, ridge pixels kept: {int((lm.lines > 0).sum())}")
    run(lm, original, "CURRENT zones")
    run(lm, {**original, "life": WIDE_LIFE}, "WIDE life zone (x 0.15-0.70, y 0.55-0.97)")
    D.TRACE_ZONES = original

    img = lm.canvas.copy()
    img[lm.lines > 0] = (255, 0, 0)
    cnt, _ = cv2.findContours(lm.mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(img, cnt, -1, (255, 160, 0), 1)
    for key, (y0, y1, x0, x1) in original.items():
        p1, p2 = (int(x0 * CANVAS), int(y0 * CANVAS)), (int(x1 * CANVAS), int(y1 * CANVAS))
        cv2.rectangle(img, p1, p2, (0, 200, 0), 1)
        cv2.putText(img, key, (p1[0] + 3, p1[1] + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 200, 0), 1)
    y0, y1, x0, x1 = WIDE_LIFE
    cv2.rectangle(img, (int(x0 * CANVAS), int(y0 * CANVAS)), (int(x1 * CANVAS), int(y1 * CANVAS)), (255, 255, 0), 1)
    img = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
    cv2.imwrite("palm_canvas_debug.png", cv2.cvtColor(img, cv2.COLOR_RGB2BGR))
    print("\nSaved palm_canvas_debug.png")


if __name__ == "__main__":
    main()