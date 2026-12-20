"""Check palm detection on a real photo. Run from backend/ with the venv active:

    python check_detect.py PHOTO_PATH

Writes palm_detect_debug.jpg (the annotated image, git-ignored) and prints what was found.
"""
import base64
import sys

from app.api.palm_deps import get_hand_detector
from app.services.palm.detection import detect_palm
from app.services.palm.errors import PalmError


def main() -> None:
    if len(sys.argv) < 2:
        print("Usage: python check_detect.py PHOTO_PATH")
        return
    with open(sys.argv[1], "rb") as f:
        data = f.read()
    try:
        out = detect_palm(data, get_hand_detector(), mode="full", with_image=True)
    except PalmError as e:
        print("Error:", e.message)
        return
    print("hand_detected:", out["hand_detected"], "| analysis_ready:", out["analysis_ready"])
    if out["guidance"]:
        print("guidance:", out["guidance"])
    print("quality:", out["quality"])
    for line in out["lines"]:
        print(f"  {line['title']:<11} {line['status']:<11} confidence={line['confidence']}  {line['note']}")
    for item in out["observations"]:
        print(" -", item)
    if out["annotated_image"]:
        with open("palm_detect_debug.jpg", "wb") as f:
            f.write(base64.b64decode(out["annotated_image"].split(",", 1)[1]))
        print("Saved palm_detect_debug.jpg")


if __name__ == "__main__":
    main()