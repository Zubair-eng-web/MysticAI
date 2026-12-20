const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
export const MAX_UPLOAD_MB = 8;

export function validateImageFile(f: File): string | null {
  if (!ALLOWED.includes(f.type)) return "Unsupported file type. Please use a JPG, PNG or WebP image.";
  if (f.size > MAX_UPLOAD_MB * 1024 * 1024) return `Image is too large. Maximum size is ${MAX_UPLOAD_MB} MB.`;
  return null;
}

export function cameraErrorMessage(e: unknown): string {
  if (typeof navigator !== "undefined" && !navigator.mediaDevices?.getUserMedia) {
    return "Camera is not available here. Camera access needs https or localhost. You can use Upload Image instead.";
  }
  const name = e instanceof DOMException ? e.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Camera permission was denied. Allow camera access in your browser settings and try again, or use Upload Image.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No camera was found on this device. You can use Upload Image instead.";
  }
  if (name === "NotReadableError" || name === "AbortError") {
    return "The camera is busy or unavailable. Another app may be using it.";
  }
  return "Could not start the camera. You can use Upload Image instead.";
}

let frameCanvas: HTMLCanvasElement | null = null;

/** Grab the current video frame as a JPEG. The canvas is reused, so no new memory is allocated per frame. */
export function grabFrame(video: HTMLVideoElement, maxSide: number, quality: number, minSide = 300): Promise<Blob | null> {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh || video.readyState < 2) return Promise.resolve(null);
  let scale = Math.min(1, maxSide / Math.max(vw, vh));
  if (Math.min(vw, vh) * scale < minSide) scale = minSide / Math.min(vw, vh);
  const w = Math.round(vw * scale);
  const h = Math.round(vh * scale);
  const canvas = frameCanvas ?? document.createElement("canvas");
  frameCanvas = canvas;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.resolve(null);
  ctx.drawImage(video, 0, 0, w, h);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/jpeg", quality));
}

/** Rotate an image 90 degrees clockwise. */
export async function rotateImage(file: Blob): Promise<File> {
  const bmp = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bmp.height;
  canvas.height = bmp.width;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bmp.close();
    throw new Error("Could not rotate the image.");
  }
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(bmp, -bmp.width / 2, -bmp.height / 2);
  bmp.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
  if (!blob) throw new Error("Could not rotate the image.");
  return new File([blob], "palm.jpg", { type: "image/jpeg" });
}