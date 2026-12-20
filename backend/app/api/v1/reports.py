from datetime import date, timedelta

from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.session import get_db
from app.models.dream import Dream
from app.models.palm import PalmReading
from app.models.report import Report
from app.models.user import User, utcnow
from app.schemas.library import ReportOut, SourceRequest
from app.schemas.numerology import NumerologyRequest
from app.services.notifications import notify
from app.services.pdf import render_pdf
from app.services.reports import dream_report, numerology_report, palm_report

router = APIRouter(prefix="/reports", tags=["reports"])
DAILY_LIMIT = 30


def _save(db: Session, user: User, kind: str, title: str, content: dict) -> Report:
    since = utcnow() - timedelta(days=1)
    used = db.scalar(select(func.count()).select_from(Report).where(Report.user_id == user.id, Report.created_at >= since))
    if (used or 0) >= DAILY_LIMIT:
        raise HTTPException(status_code=429, detail="Daily report limit reached. Please try again tomorrow.")
    report = Report(user_id=user.id, kind=kind, title=title, content=content)
    db.add(report)
    db.commit()
    db.refresh(report)
    notify(db, user.id, "report", "Report ready", report.title)
    return report


def _own(db: Session, user: User, report_id: str) -> Report:
    report = db.get(Report, report_id)
    if report is None or report.user_id != user.id:
        raise HTTPException(status_code=404, detail="Report not found")
    return report


@router.post("/numerology", response_model=ReportOut, status_code=201)
def create_numerology(body: NumerologyRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Report:
    year = body.target_year or date.today().year
    title, content = numerology_report(body.full_name, body.birth_date, year)
    return _save(db, user, "numerology", title, content)


@router.post("/dream", response_model=ReportOut, status_code=201)
def create_dream(body: SourceRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Report:
    dream = db.get(Dream, body.source_id)
    if dream is None or dream.user_id != user.id:
        raise HTTPException(status_code=404, detail="Dream not found")
    title, content = dream_report(dream)
    return _save(db, user, "dream", title, content)


@router.post("/palm", response_model=ReportOut, status_code=201)
def create_palm(body: SourceRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Report:
    reading = db.get(PalmReading, body.source_id)
    if reading is None or reading.user_id != user.id:
        raise HTTPException(status_code=404, detail="Palm reading not found")
    title, content = palm_report(reading)
    return _save(db, user, "palm", title, content)


@router.get("", response_model=list[ReportOut])
def list_reports(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> list[Report]:
    rows = db.scalars(select(Report).where(Report.user_id == user.id).order_by(Report.created_at.desc()).limit(100))
    return list(rows)


@router.get("/{report_id}", response_model=ReportOut)
def get_report(report_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Report:
    return _own(db, user, report_id)


@router.get("/{report_id}/pdf")
def download_pdf(report_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    report = _own(db, user, report_id)
    content = report.content if isinstance(report.content, dict) else {}
    data = render_pdf(report.title, content, report.created_at)
    return Response(
        content=data,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="mysticai-report-{report.id[:8]}.pdf"'},
    )


@router.delete("/{report_id}", status_code=204)
def delete_report(report_id: str, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> None:
    db.delete(_own(db, user, report_id))
    db.commit()