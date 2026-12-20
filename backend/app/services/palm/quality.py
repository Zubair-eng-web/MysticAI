from dataclasses import dataclass, field

import cv2
import numpy as np

DARK_BELOW = 40.0
BRIGHT_ABOVE = 220.0
BLUR_BELOW = 50.0


@dataclass(frozen=True)
class QualityReport:
    brightness: float
    sharpness: float
    issues: list[str] = field(default_factory=list)


def check_quality(rgb: np.ndarray) -> QualityReport:
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    brightness = float(gray.mean())
    sharpness = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    issues: list[str] = []
    if brightness < DARK_BELOW:
        issues.append("too dark")
    elif brightness > BRIGHT_ABOVE:
        issues.append("too bright")
    if sharpness < BLUR_BELOW:
        issues.append("blurry")
    return QualityReport(round(brightness, 1), round(sharpness, 1), issues)