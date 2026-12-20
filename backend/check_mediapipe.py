import cv2
import numpy
import PIL

import mediapipe as mp

print("opencv:", cv2.__version__)
print("numpy:", numpy.__version__, "| pillow:", PIL.__version__)
print("mediapipe:", getattr(mp, "__version__", "unknown"))
print("has mp.solutions:", hasattr(mp, "solutions"))
print("has mp.tasks:", hasattr(mp, "tasks"))
try:
    from mediapipe.tasks.python import vision
    print("HandLandmarker available:", hasattr(vision, "HandLandmarker"))
    print("HandLandmarkerOptions available:", hasattr(vision, "HandLandmarkerOptions"))
except Exception as e:
    print("tasks import error:", type(e).__name__, e)