"""Upload validation. The image is decoded again, so EXIF/GPS data is dropped."""
from io import BytesIO

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

from app.services.palm.errors import PalmError

MAX_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 40_000_000
MIN_SIDE = 300
MAX_SIDE = 1280
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP"}

Image.MAX_IMAGE_PIXELS = MAX_PIXELS


def load_image(data: bytes) -> np.ndarray:
    """Return an RGB uint8 array (H, W, 3), rotated upright and limited to MAX_SIDE."""
    if not data:
        raise PalmError("The file is empty.")
    if len(data) > MAX_BYTES:
        raise PalmError("Image is too large. Maximum size is 8 MB.", 413)
    try:
        with Image.open(BytesIO(data)) as img:
            if img.format not in ALLOWED_FORMATS:
                raise PalmError("Only JPEG, PNG or WebP images are allowed.", 415)
            if img.size[0] * img.size[1] > MAX_PIXELS:
                raise PalmError("The image has too many pixels. Use a smaller photo.", 413)
            img.load()
            upright = ImageOps.exif_transpose(img).convert("RGB")
            if min(upright.size) < MIN_SIDE:
                raise PalmError("The image is too small. Use a photo at least 300 pixels wide and tall.")
            if max(upright.size) > MAX_SIDE:
                upright.thumbnail((MAX_SIDE, MAX_SIDE), Image.Resampling.LANCZOS)
            return np.array(upright, dtype=np.uint8)
    except PalmError:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError):
        raise PalmError("This file is not a valid image.") from None