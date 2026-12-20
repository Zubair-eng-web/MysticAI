"""Builds saved reports (plain data) from numerology, dream and palm results. Entertainment only."""
from datetime import date

from app.models.dream import Dream
from app.models.palm import PalmReading
from app.services.numerology import build_report

DISCLAIMER = (
    "This report is for entertainment and self-reflection only. "
    "It is not a scientific prediction and not medical, psychological, legal or financial advice."
)

NUM_LABELS = [
    ("life_path", "Life Path"),
    ("destiny", "Expression (Destiny)"),
    ("soul_urge", "Soul Urge"),
    ("personality", "Personality"),
    ("birthday", "Birthday"),
    ("personal_year", "Personal Year"),
]


def _str(value: object, limit: int = 600) -> str:
    return str(value or "").strip()[:limit]


def _list(value: object) -> list:
    return value if isinstance(value, list) else []


def _dict(value: object) -> dict:
    return value if isinstance(value, dict) else {}


def _section(heading: str, paragraphs: list[str] | None = None, bullets: list[str] | None = None) -> dict:
    return {
        "heading": heading,
        "paragraphs": [p for p in (paragraphs or []) if p],
        "bullets": [b for b in (bullets or []) if b],
    }


def numerology_report(full_name: str, birth: date, year: int) -> tuple[str, dict]:
    data = build_report(full_name, birth, year)
    sections = []
    for key, label in NUM_LABELS:
        item = data[key]
        if key == "personal_year":
            label = f"Personal Year {year}"
        sections.append(_section(
            f"{label}: {item['number']} - {item['title']}",
            [item["summary"]],
            ["Keywords: " + ", ".join(item["keywords"])],
        ))
    content = {"subtitle": f"{full_name} - born {birth.isoformat()}", "sections": sections, "disclaimer": DISCLAIMER}
    return f"Numerology report: {full_name}"[:160], content


def dream_report(d: Dream) -> tuple[str, dict]:
    i = _dict(d.interpretation)
    symbols = [f"{_str(s.get('symbol'), 80)}: {_str(s.get('meaning'), 300)}" for s in _list(i.get("symbols")) if isinstance(s, dict)]
    sections = [
        _section("Your dream", [_str(d.description, 1500)]),
        _section("Summary", [_str(i.get("summary"))]),
        _section("Themes", bullets=[_str(t, 60) for t in _list(i.get("themes"))][:5]),
        _section("Symbols", bullets=symbols[:6]),
        _section("Emotions", [_str(i.get("emotions_reflection"))]),
        _section("Questions to reflect on", bullets=[_str(q, 200) for q in _list(i.get("reflection_questions"))][:4]),
        _section("A kind note", [_str(i.get("safety_note"))]),
    ]
    sections = [s for s in sections if s["paragraphs"] or s["bullets"]]
    subtitle = f"Dream date {d.dream_date.isoformat()}" + (f" - {d.category}" if d.category else "")
    return f"Dream report: {d.title}"[:160], {"subtitle": subtitle, "sections": sections, "disclaimer": DISCLAIMER}


def palm_report(r: PalmReading) -> tuple[str, dict]:
    res = _dict(r.result)
    element = _dict(res.get("element"))
    name = _str(element.get("title"), 60) or "Palm reading"
    traits = [f"{_str(t.get('title'), 80)}: {_str(t.get('text'), 300)}" for t in _list(res.get("traits")) if isinstance(t, dict)]
    lines = [
        f"{_str(x.get('title'), 40)} ({_str(x.get('status'), 20)}): {_str(x.get('text'), 300)}"
        for x in _list(res.get("lines")) if isinstance(x, dict)
    ]
    sections = [
        _section(name, [_str(element.get("summary"))], ["Keywords: " + ", ".join(_str(k, 30) for k in _list(element.get("keywords")))] if element.get("keywords") else []),
        _section("Hand shape", bullets=traits),
        _section("Palm lines", bullets=lines),
        _section("Questions to reflect on", bullets=[_str(q, 200) for q in _list(res.get("reflection_questions"))][:4]),
    ]
    sections = [s for s in sections if s["paragraphs"] or s["bullets"]]
    subtitle = f"{r.hand_side.capitalize()} hand - {r.created_at.date().isoformat()}"
    return f"Palm report: {name} ({r.hand_side} hand)"[:160], {"subtitle": subtitle, "sections": sections, "disclaimer": DISCLAIMER}