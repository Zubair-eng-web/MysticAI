"""Renders a saved report to PDF (ReportLab, built-in Helvetica). Characters outside Latin-1/Windows-1252 become '?'."""
from datetime import datetime
from io import BytesIO
from xml.sax.saxutils import escape

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer

PRIMARY = colors.HexColor("#5B3FD4")
MUTED = colors.HexColor("#6B7280")
INK = colors.HexColor("#1F2937")


def _plain(text: object) -> str:
    return str(text or "").encode("cp1252", "replace").decode("cp1252")


def _t(text: object) -> str:
    return escape(_plain(text))


def _footer(canvas, doc) -> None:
    canvas.saveState()
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MUTED)
    canvas.drawString(20 * mm, 10 * mm, "MysticAI - entertainment and self-reflection only")
    canvas.drawRightString(A4[0] - 20 * mm, 10 * mm, f"Page {doc.page}")
    canvas.restoreState()


def render_pdf(title: str, content: dict, created_at: datetime | None) -> bytes:
    base = getSampleStyleSheet()
    title_style = ParagraphStyle("title", parent=base["Title"], fontName="Helvetica-Bold", fontSize=20, leading=24, textColor=PRIMARY, alignment=0, spaceAfter=4)
    sub_style = ParagraphStyle("sub", parent=base["Normal"], fontSize=10, textColor=MUTED, spaceAfter=8)
    head_style = ParagraphStyle("head", parent=base["Heading2"], fontName="Helvetica-Bold", fontSize=13, leading=16, textColor=INK, spaceBefore=12, spaceAfter=4)
    body_style = ParagraphStyle("body", parent=base["BodyText"], fontSize=10.5, leading=15, textColor=INK)
    bullet_style = ParagraphStyle("bullet", parent=body_style, leftIndent=14, bulletIndent=2, spaceAfter=2)
    note_style = ParagraphStyle("note", parent=body_style, fontSize=9, leading=12, textColor=MUTED)

    sub = str(content.get("subtitle") or "")
    if created_at is not None:
        sub = (sub + " | " if sub else "") + "Created " + created_at.date().isoformat()

    story: list = [Paragraph(_t(title), title_style), Paragraph(_t(sub), sub_style), HRFlowable(width="100%", color=PRIMARY, thickness=1)]
    for section in content.get("sections") or []:
        if not isinstance(section, dict):
            continue
        story.append(Paragraph(_t(section.get("heading")), head_style))
        for p in section.get("paragraphs") or []:
            story.append(Paragraph(_t(p), body_style))
            story.append(Spacer(1, 3))
        for b in section.get("bullets") or []:
            story.append(Paragraph(_t(b), bullet_style, bulletText="\u2022"))
    story.append(Spacer(1, 14))
    story.append(HRFlowable(width="100%", color=MUTED, thickness=0.5))
    story.append(Spacer(1, 4))
    story.append(Paragraph(_t(content.get("disclaimer")), note_style))

    buf = BytesIO()
    doc = SimpleDocTemplate(
        buf, pagesize=A4, leftMargin=20 * mm, rightMargin=20 * mm, topMargin=18 * mm, bottomMargin=18 * mm,
        title=_plain(title)[:100], author="MysticAI",
    )
    doc.build(story, onFirstPage=_footer, onLaterPages=_footer)
    return buf.getvalue()