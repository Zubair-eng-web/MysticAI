"""Palm debug tool. Usage: python check_palm.py PHOTO_PATH (the photo stays on your PC)."""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

from app.core.config import settings
from app.services.palm.detector import MediaPipeHandDetector, resolve_model_path
from app.services.palm.errors import PalmError
from app.services.palm.features import measure_hand
from app.services.palm.lines import extract_lines, render_debug, summarize
from app.services.palm.quality import check_quality
from app.services.palm.validation import load_image


def main() -> None:
    path = resolve_model_path(settings.hand_model_path)
    print("Model file:", path, "| exists:", path.is_file())
    detector = MediaPipeHandDetector(settings.hand_model_path)
    if len(sys.argv) < 2:
        noise = np.random.default_rng(1).integers(0, 256, (480, 480, 3), dtype=np.uint8)
        print("Detector ran OK on a test image. Hands found:", len(detector.detect(noise)))
        print("Tip: python check_palm.py PHOTO_PATH")
        return
    rgb = load_image(Path(sys.argv[1]).read_bytes())
    print("Image size:", rgb.shape[1], "x", rgb.shape[0])
    print("Quality:", check_quality(rgb))
    hands = detector.detect(rgb)
    print("Hands found:", len(hands))
    if not hands:
        return
    hand = hands[0]
    h, w = rgb.shape[:2]
    try:
        print("Hand features:", measure_hand(hand, w, h))
    except PalmError as e:
        print("Hand check:", e.message)
    lm = extract_lines(rgb, hand)
    print("Line summary:", json.dumps(summarize(lm.lines, lm.mask), indent=2))
    out = Path(__file__).with_name("palm_debug.png")
    Image.fromarray(render_debug(rgb, hand, lm)).save(out)
    print("Saved debug picture:", out)


try:
    main()
except PalmError as e:
    print("Palm error:", e.status, e.message)