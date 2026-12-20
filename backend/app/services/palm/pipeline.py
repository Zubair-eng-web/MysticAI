import logging

from app.services.palm.detector import HandDetector
from app.services.palm.errors import PalmError
from app.services.palm.features import measure_hand
from app.services.palm.lines import extract_lines, summarize
from app.services.palm.quality import check_quality
from app.services.palm.reading import build_result
from app.services.palm.validation import load_image

logger = logging.getLogger("mysticai.palm")


def analyze_image(data: bytes, detector: HandDetector) -> dict:
    """Validate, check quality, detect the hand and build the reading. Nothing is written to disk."""
    rgb = load_image(data)
    quality = check_quality(rgb)
    if quality.issues:
        raise PalmError(
            "The photo is " + " and ".join(quality.issues) + ". Please retake it in good, even light and hold the camera steady."
        )
    try:
        hands = detector.detect(rgb)
    except PalmError:
        raise
    except Exception:
        logger.exception("Hand detection failed")
        raise PalmError("Hand detection is not available right now. Please try again later.", 503) from None
    if not hands:
        raise PalmError("No hand was found. Show your open palm facing the camera, fully inside the photo.")
    if len(hands) > 1:
        raise PalmError("Please show only one hand in the photo.")
    height, width = rgb.shape[:2]
    features = measure_hand(hands[0], width, height)
    # Line analysis is best effort: if it fails, the hand-shape reading is still returned.
    line_summary = None
    try:
        line_map = extract_lines(rgb, hands[0])
        line_summary = summarize(line_map.lines, line_map.mask)
    except PalmError:
        logger.info("Palm line analysis skipped for this photo")
    except Exception:
        logger.exception("Palm line analysis failed")
    return build_result(features, quality, line_summary)