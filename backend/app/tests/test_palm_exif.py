import io

import numpy as np
from PIL import Image

from app.services.palm.detection import detect_palm
from app.services.palm.validation import MAX_SIDE, load_image
from app.tests.test_palm_detection import LM, FakeDetector


def jpeg(w, h, orientation=None):
    arr = np.full((h, w, 3), 150, np.uint8)
    arr[: h // 2, : w // 2] = (250, 20, 20)  # red marker in the top-left corner
    img = Image.fromarray(arr)
    exif = Image.Exif()
    if orientation:
        exif[274] = orientation
    buf = io.BytesIO()
    img.save(buf, "JPEG", exif=exif.tobytes(), quality=95)
    return buf.getvalue()


def test_exif_rotation_is_applied():
    out = load_image(jpeg(400, 300, orientation=6))  # phone held upright
    assert out.shape[:2] == (400, 300)


def test_no_exif_keeps_size():
    assert load_image(jpeg(400, 300)).shape[:2] == (300, 400)


def test_big_photo_is_scaled_down():
    out = load_image(jpeg(2000, 1500))
    assert max(out.shape[:2]) == MAX_SIDE


def test_result_reports_the_upright_size_and_normalized_points():
    res = detect_palm(jpeg(640, 480, orientation=6), FakeDetector([LM]), mode="fast", with_image=False)
    assert res["image"] == {"width": 480, "height": 640}
    assert all(0 <= p["x"] <= 1 and 0 <= p["y"] <= 1 for p in res["hand"]["landmarks"])