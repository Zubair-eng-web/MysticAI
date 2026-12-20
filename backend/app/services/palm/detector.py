import logging
import threading
from pathlib import Path
from typing import Protocol

import numpy as np

from app.services.palm.errors import PalmError

logger = logging.getLogger("mysticai.palm")
BACKEND_DIR = Path(__file__).resolve().parents[3]

Landmarks = list[tuple[float, float]]


def resolve_model_path(value: str) -> Path:
    p = Path(value)
    return p if p.is_absolute() else BACKEND_DIR / p


class HandDetector(Protocol):
    def detect(self, rgb: np.ndarray) -> list[Landmarks]:
        """Return one list of 21 normalized (x, y) landmarks per detected hand."""
        ...


class MediaPipeHandDetector:
    def __init__(self, model_path: str) -> None:
        self._path = resolve_model_path(model_path)
        self._landmarker = None
        self._lock = threading.Lock()

    def _get(self):
        if self._landmarker is None:
            if not self._path.is_file():
                raise PalmError("Palm analysis is not set up yet. Ask the administrator to install the hand model.", 503)
            try:
                from mediapipe.tasks import python as mp_tasks
                from mediapipe.tasks.python import vision

                options = vision.HandLandmarkerOptions(
                    base_options=mp_tasks.BaseOptions(model_asset_path=str(self._path)),
                    running_mode=vision.RunningMode.IMAGE,
                    num_hands=2,
                    min_hand_detection_confidence=0.5,
                )
                self._landmarker = vision.HandLandmarker.create_from_options(options)
            except Exception:
                logger.exception("Could not start the hand detector")
                raise PalmError("Hand detection could not be started. Please try again later.", 503) from None
        return self._landmarker

    def detect(self, rgb: np.ndarray) -> list[Landmarks]:
        import mediapipe as mp

        with self._lock:
            landmarker = self._get()
            image = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb))
            result = landmarker.detect(image)
        return [[(float(p.x), float(p.y)) for p in hand] for hand in result.hand_landmarks]