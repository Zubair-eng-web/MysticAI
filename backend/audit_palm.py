"""Palm detection audit with real measurements. Changes no project file.
Run from backend/ with the venv active:  python audit_palm.py
Compares landmarks and lines on transformed copies of every photo in test_palms.
Consistency checks, not ground truth: they show the detector is stable, not that a line is the true crease.
"""
import glob
import math
import os
import traceback

import cv2
import numpy as np

from app.api.palm_deps import get_hand_detector
from app.services.palm.detection import detect_palm

DIR = r"D:\MysticAI\test_palms"
OUT = r"D:\MysticAI\palm_audit_report.txt"
KEYS = ("heart", "head", "life", "fate")
rows = []


def log(s=""):
    print(s)
    rows.append(s)


def read(path):
    return cv2.imdecode(np.fromfile(path, dtype=np.uint8), cv2.IMREAD_COLOR)


def enc(img):
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 92])
    return buf.tobytes()


def wrap(a):
    return (a + 180) % 360 - 180


def variants(img):
    h, w = img.shape[:2]
    s = 200.0 / min(h, w)
    rng = np.random.default_rng(0)
    # name: (image, point transform or None, angle shift or None)
    return {
        "original": (img, lambda x, y: (x, y), 0),
        "mirror": (cv2.flip(img, 1), lambda x, y: (1 - x, y), "mirror"),
        "rot90cw": (cv2.rotate(img, cv2.ROTATE_90_CLOCKWISE), lambda x, y: (1 - y, x), 90),
        "rot180": (cv2.rotate(img, cv2.ROTATE_180), lambda x, y: (1 - x, 1 - y), 180),
        "rot270": (cv2.rotate(img, cv2.ROTATE_90_COUNTERCLOCKWISE), lambda x, y: (y, 1 - x), -90),
        "dark": (cv2.convertScaleAbs(img, alpha=0.3, beta=0), lambda x, y: (x, y), 0),
        "washed": (cv2.convertScaleAbs(img, alpha=0.5, beta=110), lambda x, y: (x, y), 0),
        "blur": (cv2.GaussianBlur(img, (0, 0), 6), lambda x, y: (x, y), 0),
        "lowres200": (cv2.resize(img, None, fx=s, fy=s, interpolation=cv2.INTER_AREA), lambda x, y: (x, y), 0),
        "NOPALM_blank": (np.full((600, 800, 3), 128, np.uint8), None, None),
        "NOPALM_noise": (rng.integers(0, 255, (600, 800, 3), dtype=np.uint8), None, None),
    }


def alignment(gray, poly, w, h):
    """How much darker the line is than the skin on both sides, measured on the ORIGINAL photo (0-255)."""
    if len(poly) < 3:
        return None
    pts = np.array([(p["x"] * w, p["y"] * h) for p in poly], np.float32)
    d = np.gradient(pts, axis=0)
    n = np.stack([-d[:, 1], d[:, 0]], 1)
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-6
    off = max(4.0, 0.02 * min(w, h))
    lowest = cv2.erode(gray, np.ones((5, 5), np.uint8))

    def at(img, p):
        x = np.clip(np.round(p[:, 0]).astype(int), 0, w - 1)
        y = np.clip(np.round(p[:, 1]).astype(int), 0, h - 1)
        return img[y, x].astype(np.float32)

    ring = (at(gray, pts + n * off) + at(gray, pts - n * off)) / 2
    return float(ring.mean() - at(lowest, pts).mean())


def cell(item, gray, w, h):
    if item["status"] not in ("clear", "faint"):
        return "-"
    a = alignment(gray, item["polyline"], w, h)
    return f"{item['status'][0].upper()}{item['confidence']:.2f}/a{a:+.0f}" if a is not None else f"{item['status'][0].upper()}{item['confidence']:.2f}"


def main():
    det = get_hand_detector()
    files = [f for f in sorted(glob.glob(os.path.join(DIR, "*.*")))
             if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))
             and not os.path.basename(f).lower().startswith(("debug_", "canvas_"))]
    log("Legend: line cell = status letter (C clear, F faint) + confidence / a = alignment on the original photo (line darker than skin beside it, 0-255). '-' = not detected.")
    log("Landmark error = mean distance to the expected landmark, in % of the shorter image side.\n")
    for f in files:
        img = read(f)
        log(f"##### {os.path.basename(f)}  ({img.shape[1]}x{img.shape[0]})")
        log(f"{'variant':<14}{'hand':<6}{'ready':<6}{'orient':<9}{'lm':<4}{'lm err%':<9}{'ang err':<9}" + "".join(f"{k:<16}" for k in KEYS))
        base = None
        for name, (im, tf, shift) in variants(img).items():
            h, w = im.shape[:2]
            gray = cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), max(1.0, 0.004 * min(h, w)))
            try:
                out = detect_palm(enc(im), det, mode="full", with_image=False)
            except Exception as e:
                log(f"{name:<14}ERROR {type(e).__name__}: {str(e)[:70]}")
                continue
            hand = out["hand"]
            if not hand:
                note = "no hand (correct)" if name.startswith("NOPALM") else "NO HAND FOUND"
                log(f"{name:<14}{'no':<6}{'-':<6}{'-':<9}{'-':<4}{'-':<9}{'-':<9}{note}  {out['guidance'][:50]}")
                continue
            lms = [(p["x"], p["y"]) for p in hand["landmarks"]]
            ang = hand["orientation"]["angle_deg"]
            err = ang_err = "-"
            if name == "original":
                base = (lms, ang)
            elif base is not None and tf is not None and len(lms) == len(base[0]):
                exp = [tf(x, y) for x, y in base[0]]
                m = min(h, w)
                err = f"{np.mean([math.hypot((a - c) * w, (b - d) * h) for (a, b), (c, d) in zip(exp, lms)]) / m * 100:.1f}"
                want = -base[1] if shift == "mirror" else base[1] + shift
                ang_err = f"{abs(wrap(ang - want)):.0f}"
            by = {i["key"]: i for i in out["lines"]}
            cells = "".join(f"{cell(by[k], gray, w, h) if k in by else '?':<16}" for k in KEYS)
            log(f"{name:<14}{'yes':<6}{'yes' if out['analysis_ready'] else 'no':<6}{hand['orientation']['direction'][8:]:<9}{len(lms):<4}{err:<9}{ang_err:<9}{cells}")
            if not out["analysis_ready"]:
                log(f"{'':<14}guidance: {out['guidance']}")
        log("")
    log("##### where hand_side is used in the app code (not tests)")
    root = r"D:\MysticAI\backend\app"
    for dp, _, fn in os.walk(root):
        if "__pycache__" in dp or (os.sep + "tests") in dp:
            continue
        for name in fn:
            if name.endswith(".py"):
                p = os.path.join(dp, name)
                for i, line in enumerate(open(p, encoding="utf-8", errors="ignore"), 1):
                    if "hand_side" in line:
                        log(f"{os.path.relpath(p, root)}:{i}: {line.strip()[:110]}")
    open(OUT, "w", encoding="utf-8").write("\n".join(rows))
    log(f"\nSaved {OUT}")


try:
    main()
except Exception:
    traceback.print_exc()