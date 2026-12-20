"""Print line numbers for one photo, to tune thresholds. Usage: python tune_palm.py PHOTO_PATH"""
import sys

from app.core.config import settings
from app.services.palm.detector import MediaPipeHandDetector
from app.services.palm.lines import extract_lines, summarize
from app.services.palm.reading import classify_line
from app.services.palm.validation import load_image

if len(sys.argv) < 2:
    sys.exit("Usage: python tune_palm.py PHOTO_PATH")
with open(sys.argv[1], "rb") as f:
    rgb = load_image(f.read())
hands = MediaPipeHandDetector(settings.hand_model_path).detect(rgb)
if len(hands) != 1:
    sys.exit(f"Expected exactly one hand, found {len(hands)}")
summary = summarize(*(lambda m: (m.lines, m.mask))(extract_lines(rgb, hands[0])))
print(f"{'line':<8}{'ink':>8}{'extent':>9}  status")
for name, s in summary.items():
    print(f"{name:<8}{s['ink']:>8}{s['extent']:>9}  {classify_line(s['extent'], s['ink'])}")