"""Why is the life line short? Sweeps the ridge cutoff and tests with and without the 'used' mask.
Run from backend/ with the venv active:  python tune_life.py PHOTO_PATH
"""
import sys
import traceback

import cv2
import numpy as np

from app.api.palm_deps import get_hand_detector
from app.services.palm import detection as D
from app.services.palm import lines as L
from app.services.palm.validation import load_image


def top_lengths(lm, key, used):
    y0, y1, x0, x1 = D.TRACE_ZONES[key]
    ys, ye, xs, xe = int(y0 * L.CANVAS), int(y1 * L.CANVAS), int(x0 * L.CANVAS), int(x1 * L.CANVAS)
    free = (lm.lines[ys:ye, xs:xe] > 0) & (lm.mask[ys:ye, xs:xe] > 0) & ~used[ys:ye, xs:xe]
    skel = D._skeleton(free.astype(np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(skel.astype(np.uint8), connectivity=8)
    lens = sorted((int(stats[i, cv2.CC_STAT_HEIGHT]) for i in range(1, n)), reverse=True)[:4]
    return lens, ye - ys


def score(t):
    return 0.40 * min(1.0, t.span / 0.8) + 0.25 * min(1.0, t.depth / 30.0) + 0.20 * t.strength + 0.15 * t.continuity


def main():
    rgb = load_image(open(sys.argv[1], "rb").read())
    hand = max(get_hand_detector().detect(rgb), key=D._area)
    print("cv2.ximgproc (thinning) available:", hasattr(cv2, "ximgproc"))
    for p in (90, 85, 80, 75, 70):
        L.KEEP_PERCENTILE = p
        lm = L.extract_lines(rgb, hand)
        gray = cv2.GaussianBlur(cv2.cvtColor(lm.canvas, cv2.COLOR_RGB2GRAY), (3, 3), 0).astype(np.float32)
        print(f"\n=== KEEP_PERCENTILE={p}  (ridge pixels kept: {int((lm.lines > 0).sum())}) ===")
        empty = np.zeros((L.CANVAS, L.CANVAS), bool)
        t = D._trace_zone("life", lm, empty, gray)
        lens, zl = top_lengths(lm, "life", empty)
        print(f"life, nothing blocked : longest pieces (px) {lens} of zone {zl}px", end="")
        print(f" -> span={t.span:.2f} depth={t.depth:.1f} conf={score(t):.2f}" if t else " -> NO TRACE")
        used = np.zeros((L.CANVAS, L.CANVAS), bool)
        for key in ("heart", "head"):
            tr = D._trace_zone(key, lm, used, gray)
            if tr is not None and tr.span >= 0.35 and tr.depth >= D.MIN_DEPTH:
                used |= tr.component
        t2 = D._trace_zone("life", lm, used, gray)
        lens2, _ = top_lengths(lm, "life", used)
        print(f"life, after heart+head: longest pieces (px) {lens2}", end="")
        print(f" -> span={t2.span:.2f} depth={t2.depth:.1f} conf={score(t2):.2f}" if t2 else " -> NO TRACE")
        if p == 80:
            img = lm.canvas.copy()
            img[lm.lines > 0] = (255, 0, 0)
            for key, (y0, y1, x0, x1) in D.TRACE_ZONES.items():
                cv2.rectangle(img, (int(x0 * 384), int(y0 * 384)), (int(x1 * 384), int(y1 * 384)), (0, 200, 0), 1)
                cv2.putText(img, key, (int(x0 * 384) + 3, int(y0 * 384) + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 200, 0), 1)
            img = cv2.resize(img, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
            cv2.imwrite("palm_canvas_p80.png", cv2.cvtColor(img, cv2.COLOR_RGB2BGR))
    print("\nSaved palm_canvas_p80.png")


try:
    main()
except Exception:
    traceback.print_exc(file=sys.stdout)