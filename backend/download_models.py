"""Download the MediaPipe hand model (about 8 MB) into backend/models/."""
from pathlib import Path

import httpx

URL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task"
DEST = Path(__file__).resolve().parent / "models" / "hand_landmarker.task"


def main() -> None:
    if DEST.is_file() and DEST.stat().st_size > 1_000_000:
        print("Model already present:", DEST)
        return
    DEST.parent.mkdir(parents=True, exist_ok=True)
    part = DEST.with_suffix(".part")
    with httpx.stream("GET", URL, follow_redirects=True, timeout=120) as r:
        r.raise_for_status()
        with open(part, "wb") as f:
            for chunk in r.iter_bytes():
                f.write(chunk)
    if part.stat().st_size < 1_000_000:
        part.unlink()
        raise SystemExit("Download looks incomplete. Try again.")
    part.replace(DEST)
    print("Saved:", DEST, f"({DEST.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()