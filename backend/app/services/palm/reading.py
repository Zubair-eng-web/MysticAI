"""Hand-shape and palm-line reading. Entertainment only. Thresholds are approximate."""
from app.services.palm.features import HandFeatures
from app.services.palm.quality import QualityReport

SQUARE_PALM_BELOW = 1.40   # palm length / palm width
LONG_FINGERS_FROM = 0.80   # middle finger length / palm length

# Palm lines: how far a line stretches across its zone (extent) and how much ink it covers.
LINE_CLEAR_FROM = 0.60
LINE_FAINT_FROM = 0.35
LINE_MIN_INK = 0.02

DISCLAIMER = (
    "Palmistry is for entertainment and self-reflection only. "
    "It is not a scientific prediction and not medical or psychological advice."
)

ELEMENTS: dict[str, tuple[str, list[str], str, list[str]]] = {
    "earth": ("Earth hand", ["practical", "steady", "patient"],
              "A square palm with shorter fingers. Traditionally linked with a practical, steady and hands-on way of doing things.",
              ["Which routines make you feel most grounded?", "Where could a little spontaneity help you?"]),
    "air": ("Air hand", ["curious", "communicative", "analytical"],
            "A square palm with longer fingers. Traditionally linked with curiosity, conversation and quick thinking.",
            ["What topic are you most curious about right now?", "When do you prefer talking things through over acting?"]),
    "fire": ("Fire hand", ["energetic", "spontaneous", "bold"],
             "A longer palm with shorter fingers. Traditionally linked with energy, enthusiasm and acting on instinct.",
             ["What project makes you feel most energized?", "How do you recharge after a busy stretch?"]),
    "water": ("Water hand", ["sensitive", "imaginative", "intuitive"],
              "A longer palm with longer fingers. Traditionally linked with sensitivity, imagination and a strong inner life.",
              ["What helps you feel calm when emotions run high?", "How do you like to express your creativity?"]),
}

PALM_TRAITS = {
    "square": ("Palm shape: square", "Your palm is about as wide as it is long. Traditionally linked with a grounded, practical style."),
    "long": ("Palm shape: long", "Your palm is longer than it is wide. Traditionally linked with a sensitive, imaginative style."),
}
FINGER_TRAITS = {
    "long": ("Fingers: longer", "Your fingers are long compared to your palm. Traditionally linked with attention to detail and thoughtfulness."),
    "short": ("Fingers: shorter", "Your fingers are short compared to your palm. Traditionally linked with directness and a quick, instinctive style."),
}

UNCERTAIN_TEXT = "This line could not be detected reliably in this photo, so it is not interpreted. A sharper, brighter photo may help."
LINES: dict[str, tuple[str, dict[str, str]]] = {
    "heart": ("Heart line", {
        "clear": "A clearly visible heart line. Traditionally linked with openness and steady feelings in relationships.",
        "faint": "A softer heart line. Traditionally linked with a more reserved, private way of handling feelings.",
    }),
    "head": ("Head line", {
        "clear": "A clearly visible head line. Traditionally linked with focused, clear thinking.",
        "faint": "A softer head line. Traditionally linked with a flexible, intuitive way of thinking.",
    }),
    "life": ("Life line", {
        "clear": "A clearly visible life line. Traditionally linked with energy and a steady rhythm in daily life.",
        "faint": "A softer life line. Traditionally linked with a calmer, more reserved energy. Line depth says nothing about health or lifespan.",
    }),
}


def classify(palm_ratio: float, finger_ratio: float) -> tuple[str, str, str]:
    palm = "square" if palm_ratio < SQUARE_PALM_BELOW else "long"
    fingers = "long" if finger_ratio >= LONG_FINGERS_FROM else "short"
    element = {
        ("square", "short"): "earth",
        ("square", "long"): "air",
        ("long", "short"): "fire",
        ("long", "long"): "water",
    }[(palm, fingers)]
    return palm, fingers, element


def classify_line(extent: float, ink: float) -> str:
    if ink < LINE_MIN_INK or extent < LINE_FAINT_FROM:
        return "uncertain"
    return "clear" if extent >= LINE_CLEAR_FROM else "faint"


def build_lines(summary: dict[str, dict[str, float]] | None) -> list[dict]:
    if not summary:
        return []
    out: list[dict] = []
    for key, (title, texts) in LINES.items():
        stats = summary.get(key)
        if not stats:
            continue
        status = classify_line(stats["extent"], stats["ink"])
        out.append({
            "key": key,
            "title": title,
            "status": status,
            "text": texts.get(status, UNCERTAIN_TEXT),
            "extent": stats["extent"],
            "ink": stats["ink"],
        })
    return out


def build_result(features: HandFeatures, quality: QualityReport, line_summary: dict[str, dict[str, float]] | None = None) -> dict:
    palm, fingers, element = classify(features.palm_ratio, features.finger_ratio)
    title, keywords, summary, questions = ELEMENTS[element]
    return {
        "element": {"key": element, "title": title, "keywords": keywords, "summary": summary},
        "traits": [
            {"title": PALM_TRAITS[palm][0], "text": PALM_TRAITS[palm][1]},
            {"title": FINGER_TRAITS[fingers][0], "text": FINGER_TRAITS[fingers][1]},
        ],
        "reflection_questions": questions,
        "features": {
            "palm_ratio": features.palm_ratio,
            "finger_ratio": features.finger_ratio,
            "hand_size": features.hand_size,
        },
        "quality": {"brightness": quality.brightness, "sharpness": quality.sharpness},
        "lines": build_lines(line_summary),
        "image_stored": False,
        "disclaimer": DISCLAIMER,
    }