from functools import lru_cache

from app.core.config import settings
from app.services.palm.detector import MediaPipeHandDetector


@lru_cache
def get_hand_detector() -> MediaPipeHandDetector:
    return MediaPipeHandDetector(settings.hand_model_path)