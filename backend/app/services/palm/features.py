import math
from dataclasses import dataclass

from app.services.palm.detector import Landmarks
from app.services.palm.errors import PalmError

WRIST, INDEX_MCP, MIDDLE_MCP, MIDDLE_TIP, PINKY_MCP = 0, 5, 9, 12, 17
FINGERS = [(6, 8), (10, 12), (14, 16), (18, 20)]  # (middle joint, tip) for index..pinky
MIN_HAND_SIZE = 0.15  # palm length as a share of the shorter image side
EDGE_TOLERANCE = 0.02


@dataclass(frozen=True)
class HandFeatures:
    palm_ratio: float
    finger_ratio: float
    hand_size: float


def _dist(a: tuple[float, float], b: tuple[float, float]) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def measure_hand(landmarks: Landmarks, width: int, height: int) -> HandFeatures:
    if len(landmarks) != 21:
        raise PalmError("The hand could not be read clearly. Please try another photo.")
    if any(x < -EDGE_TOLERANCE or x > 1 + EDGE_TOLERANCE or y < -EDGE_TOLERANCE or y > 1 + EDGE_TOLERANCE for x, y in landmarks):
        raise PalmError("Part of your hand is cut off at the edge of the photo. Keep the whole hand inside the picture.")
    pts = [(x * width, y * height) for x, y in landmarks]
    palm_length = _dist(pts[WRIST], pts[MIDDLE_MCP])
    palm_width = _dist(pts[INDEX_MCP], pts[PINKY_MCP])
    if palm_length <= 0 or palm_width <= 0:
        raise PalmError("The hand could not be read clearly. Please try another photo.")
    hand_size = palm_length / min(width, height)
    if hand_size < MIN_HAND_SIZE:
        raise PalmError("Your hand looks too small in the photo. Move closer so the hand fills more of the picture.")
    for pip, tip in FINGERS:
        if _dist(pts[WRIST], pts[tip]) <= _dist(pts[WRIST], pts[pip]) * 1.05:
            raise PalmError("Open your hand flat and spread your fingers, with the palm facing the camera.")
    finger_length = _dist(pts[MIDDLE_MCP], pts[MIDDLE_TIP])
    return HandFeatures(
        palm_ratio=round(palm_length / palm_width, 3),
        finger_ratio=round(finger_length / palm_length, 3),
        hand_size=round(hand_size, 3),
    )