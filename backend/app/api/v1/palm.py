from datetime import timedelta

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.api.palm_deps import get_hand_detector
from app.database.session import get_db
from app.models.palm import PalmReading
from app.models.user import User, utcnow
from app.schemas.palm import PalmOut
from app.schemas.palm_detect import PalmDetectOut
from app.services.palm.detection import detect_palm
from app.services.palm.detector import HandDetector
from app.services.palm.errors import PalmError
from app.services.palm.pipeline import analyze_image
from app.services.palm.throttle import FAST_THROTTLE, FULL_THROTTLE
from app.services.palm.validation import MAX_BYTES
from app.services.notifications import notify

router = APIRouter(prefix="/palm", tags=["palm"])
DAILY_LIMIT = 20


def _readings_today(db: Session, user: User) -> int:
    since = utcnow() - timedelta(days=1)
    used = db.scalar(select(func.count()).select_from(PalmReading).where(PalmReading.user_id == user.id, PalmReading.created_at >= since))
    return used or 0


@router.post("/analyze", response_model=PalmOut, status_code=201)
def analyze(
    file: UploadFile = File(...),
    hand_side: str = Form(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    detector: HandDetector = Depends(get_hand_detector),
) -> PalmReading:
    if hand_side not in ("left", "right"):
        raise HTTPException(status_code=422, detail="Choose left or right hand")
    if _readings_today(db, user) >= DAILY_LIMIT:
        raise HTTPException(status_code=429, detail="Daily palm reading limit reached. Please try again tomorrow.")
    data = file.file.read(MAX_BYTES + 1)
    try:
        result = analyze_image(data, detector)
    except PalmError as e:
        raise HTTPException(status_code=e.status, detail=e.message) from None
    reading = PalmReading(user_id=user.id, hand_side=hand_side, result=result)
    db.add(reading)
    db.commit()
    db.refresh(reading)
    notify(db, user.id, "palm", "Palm reading saved", f"{hand_side.capitalize()} hand reading")
    return reading


@router.post("/detect", response_model=PalmDetectOut)
def detect(
    file: UploadFile = File(...),
    hand_side: str = Form("right"),
    mode: str = Form("full"),
    include_image: bool = Form(True),
    save: bool = Form(False),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    detector: HandDetector = Depends(get_hand_detector),
) -> dict:
    """Detect hand, landmarks and palm lines for overlays. Stateless: the photo is never stored.
    mode=fast: hand only (live camera frames). mode=full: lines and report. save=true also stores the reading."""
    if hand_side not in ("left", "right"):
        raise HTTPException(status_code=422, detail="Choose left or right hand")
    if mode not in ("fast", "full"):
        raise HTTPException(status_code=422, detail="Mode must be fast or full")
    if save and mode != "full":
        raise HTTPException(status_code=422, detail="Saving needs full mode")
    throttle = FAST_THROTTLE if mode == "fast" else FULL_THROTTLE
    if not throttle.allow(user.id):
        raise HTTPException(status_code=429, detail="Too many detection requests. Please slow down a little.")
    if save and _readings_today(db, user) >= DAILY_LIMIT:
        raise HTTPException(status_code=429, detail="Daily palm reading limit reached. Please try again tomorrow.")
    data = file.file.read(MAX_BYTES + 1)
    try:
        result = detect_palm(data, detector, mode=mode, with_image=include_image)
    except PalmError as e:
        raise HTTPException(status_code=e.status, detail=e.message) from None
    if save:
        if not result["analysis_ready"] or not result["interpretation"]:
            raise HTTPException(status_code=422, detail=result["guidance"] or "This photo could not be analyzed. Please try again.")
        reading = PalmReading(user_id=user.id, hand_side=hand_side, result=result["interpretation"])
        db.add(reading)
        db.commit()
        db.refresh(reading)
        notify(db, user.id, "palm", "Palm reading saved", f"{hand_side.capitalize()} hand reading")
        result["saved_reading_id"] = reading.id
    return result


@router.get("/readings", response_model=list[PalmOut])
def list_readings(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[PalmReading]:
    rows = db.scalars(select(PalmReading).where(PalmReading.user_id == user.id).order_by(PalmReading.created_at.desc()).limit(100))
    return list(rows)


def _own(db: Session, user: User, reading_id: str) -> PalmReading:
    reading = db.get(PalmReading, reading_id)
    if reading is None or reading.user_id != user.id:
        raise HTTPException(status_code=404, detail="Reading not found")
    return reading


@router.get("/readings/{reading_id}", response_model=PalmOut)
def get_reading(reading_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> PalmReading:
    return _own(db, user, reading_id)


@router.delete("/readings/{reading_id}", status_code=204)
def delete_reading(reading_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    db.delete(_own(db, user, reading_id))
    db.commit()