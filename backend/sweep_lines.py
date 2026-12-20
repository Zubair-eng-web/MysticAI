"""Shows all 4 palm lines for every photo in test_palms at different ridge cutoffs. Changes no project file.
Run from backend/ with the venv active:  python sweep_lines.py
"""
import glob
import os
import traceback

from app.api.palm_deps import get_hand_detector
from app.services.palm import lines as L
from app.services.palm.detection import detect_palm

DIR = r"D:\MysticAI\test_palms"
KEYS = ("heart", "head", "life", "fate")


def cell(item):
    if item["status"] in ("clear", "faint"):
        return f"{item['status']}({item['confidence']})"
    return "-"


try:
    det = get_hand_detector()
    files = [f for f in sorted(glob.glob(os.path.join(DIR, "*.*")))
             if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp"))
             and not os.path.basename(f).lower().startswith(("debug_", "canvas_"))]
    for f in files:
        data = open(f, "rb").read()
        print(f"\n##### {os.path.basename(f)}")
        print(f"{'cutoff':<7}" + "".join(f"{k:<18}" for k in KEYS))
        for p in (90, 85, 80, 75, 70):
            L.KEEP_PERCENTILE = p
            out = detect_palm(data, det, mode="full", with_image=False)
            if not out["lines"]:
                print(f"{p:<7}no lines ({out['guidance'] or 'no hand'})")
                continue
            by = {i["key"]: i for i in out["lines"]}
            print(f"{p:<7}" + "".join(f"{cell(by[k]):<18}" for k in KEYS))
except Exception:
    traceback.print_exc()