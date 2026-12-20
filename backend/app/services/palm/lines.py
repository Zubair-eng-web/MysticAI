"""Palm line extraction. The palm is warped to a fixed square, then dark ridges are found (OpenCV only)."""
from dataclasses import dataclass

import cv2
import numpy as np

from app.services.palm.detector import Landmarks
from app.services.palm.errors import PalmError

CANVAS = 384
# Where landmarks 5 (index knuckle), 17 (pinky knuckle) and 0 (wrist) land on the canvas (fractions).
LANDMARK_DST = {5: (0.35, 0.22), 17: (0.90, 0.22), 0: (0.625, 0.92)}
MASK_POINTS = [0, 1, 2, 5, 9, 13, 17]
# name: (y0, y1, x0, x1) as canvas fractions. Pinky side is always on the right.
ZONES = {
    "heart": (0.28, 0.42, 0.30, 0.95),
    "head": (0.42, 0.60, 0.30, 0.90),
    "life": (0.60, 0.95, 0.30, 0.70),
}
SIGMAS = (1.5, 2.5)
KEEP_PERCENTILE = 85
MIN_COMPONENT = 40


@dataclass(frozen=True)
class LineMap:
    canvas: np.ndarray
    mask: np.ndarray
    lines: np.ndarray
    # Added in Phase 10C-2 (optional, so older code that builds a LineMap still works).
    matrix: np.ndarray | None = None   # 2x3 affine: image pixels -> canvas pixels
    ridge: np.ndarray | None = None    # ridge response on the canvas
    ridge_ref: float = 0.0             # 99th percentile of the ridge response inside the palm


def warp_palm(rgb: np.ndarray, landmarks: Landmarks) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return (canvas, palm mask, affine matrix)."""
    h, w = rgb.shape[:2]
    pts = np.array([(x * w, y * h) for x, y in landmarks], dtype=np.float32)
    src = np.float32([pts[5], pts[17], pts[0]])
    v1 = src[1] - src[0]
    v2 = src[2] - src[0]
    area = abs(float(v1[0] * v2[1] - v1[1] * v2[0])) / 2
    if area < 100:
        raise PalmError("The hand could not be read clearly. Please try another photo.")
    dst = np.float32([[LANDMARK_DST[i][0] * CANVAS, LANDMARK_DST[i][1] * CANVAS] for i in (5, 17, 0)])
    m = cv2.getAffineTransform(src, dst)
    canvas = cv2.warpAffine(rgb, m, (CANVAS, CANVAS), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    poly = cv2.transform(pts[MASK_POINTS].reshape(-1, 1, 2), m).reshape(-1, 2).astype(np.int32)
    mask = np.zeros((CANVAS, CANVAS), np.uint8)
    cv2.fillPoly(mask, [poly], 255)
    mask = cv2.erode(mask, np.ones((9, 9), np.uint8))
    return canvas, mask, m


def ridge_response(gray: np.ndarray) -> np.ndarray:
    """Strength of dark, thin, line-like structures (multi-scale Hessian)."""
    g = gray.astype(np.float32) / 255.0
    out = np.zeros_like(g)
    for sigma in SIGMAS:
        s = cv2.GaussianBlur(g, (0, 0), sigma)
        hxx = cv2.Sobel(s, cv2.CV_32F, 2, 0, ksize=3)
        hyy = cv2.Sobel(s, cv2.CV_32F, 0, 2, ksize=3)
        hxy = cv2.Sobel(s, cv2.CV_32F, 1, 1, ksize=3)
        mean = (hxx + hyy) / 2
        tmp = np.sqrt(((hxx - hyy) / 2) ** 2 + hxy**2)
        l1, l2 = mean + tmp, mean - tmp
        r = np.where(l1 > 0, l1 - np.abs(l2), 0.0)
        out = np.maximum(out, np.maximum(r, 0.0) * sigma**2)
    return out


def extract_lines(rgb: np.ndarray, landmarks: Landmarks, percentile: float | None = None) -> LineMap:
    canvas, mask, matrix = warp_palm(rgb, landmarks)
    inside = mask > 0
    if int(inside.sum()) < 5000:
        raise PalmError("The palm area is too small in the photo. Move closer and show the full palm.")
    gray = cv2.cvtColor(canvas, cv2.COLOR_RGB2GRAY)
    gray = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8)).apply(gray)
    r = ridge_response(gray)
    thr = np.percentile(r[inside], KEEP_PERCENTILE if percentile is None else percentile)
    binary = ((r > thr) & inside).astype(np.uint8)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(binary, connectivity=8)
    keep = np.zeros_like(binary)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] >= MIN_COMPONENT:
            keep[labels == i] = 1
    ref = float(np.percentile(r[inside], 99))
    return LineMap(canvas=canvas, mask=mask, lines=keep, matrix=matrix, ridge=r, ridge_ref=ref)


def summarize(lines: np.ndarray, mask: np.ndarray) -> dict[str, dict[str, float]]:
    """Per zone: ink (share of palm pixels that are line) and extent (how far the line stretches across the zone)."""
    out: dict[str, dict[str, float]] = {}
    for name, (y0, y1, x0, x1) in ZONES.items():
        ys, ye, xs, xe = int(y0 * CANVAS), int(y1 * CANVAS), int(x0 * CANVAS), int(x1 * CANVAS)
        zl = lines[ys:ye, xs:xe] > 0
        zm = mask[ys:ye, xs:xe] > 0
        area = int(zm.sum())
        ink = float((zl & zm).sum() / area) if area else 0.0
        extent = float(zl.any(axis=1).mean()) if name == "life" else float(zl.any(axis=0).mean())
        out[name] = {"ink": round(ink, 3), "extent": round(extent, 3)}
    return out


def render_debug(rgb: np.ndarray, landmarks: Landmarks, lm: LineMap) -> np.ndarray:
    h, w = rgb.shape[:2]
    left = rgb.copy()
    for x, y in landmarks:
        cv2.circle(left, (int(x * w), int(y * h)), max(3, w // 150), (255, 0, 0), -1)
    left = cv2.resize(left, (max(1, int(w * CANVAS / h)), CANVAS))
    right = lm.canvas.copy()
    right[lm.lines > 0] = (255, 0, 0)
    contours, _ = cv2.findContours(lm.mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(right, contours, -1, (255, 160, 0), 1)
    for name, (y0, y1, x0, x1) in ZONES.items():
        p1 = (int(x0 * CANVAS), int(y0 * CANVAS))
        p2 = (int(x1 * CANVAS), int(y1 * CANVAS))
        cv2.rectangle(right, p1, p2, (0, 200, 0), 1)
        cv2.putText(right, name, (p1[0] + 3, p1[1] + 12), cv2.FONT_HERSHEY_SIMPLEX, 0.4, (0, 200, 0), 1)
    return np.hstack([left, right])