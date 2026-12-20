"""Deterministic numerology engine (Pythagorean system). Entertainment only."""
from __future__ import annotations

import re
import unicodedata
from datetime import date

MASTER_NUMBERS = frozenset({11, 22, 33})
VOWELS = frozenset("AEIOU")
LETTER_VALUES: dict[str, int] = {
    ch: value
    for value, letters in enumerate(
        ["AJS", "BKT", "CLU", "DMV", "ENW", "FOX", "GPY", "HQZ", "IR"], start=1
    )
    for ch in letters
}

DISCLAIMER = (
    "Numerology is for entertainment and self-reflection only. "
    "It is not a scientific prediction and not medical or psychological advice."
)

MEANINGS: dict[int, tuple[str, list[str], str]] = {
    1: ("The Initiator", ["leadership", "independence", "ambition"],
        "Self-driven and pioneering. You like to start things and lead the way. Watch for stubbornness."),
    2: ("The Peacemaker", ["cooperation", "sensitivity", "balance"],
        "Diplomatic and caring. You work best in partnership. Watch for over-sensitivity."),
    3: ("The Communicator", ["creativity", "expression", "optimism"],
        "Expressive and social. You bring ideas and joy to others. Watch for scattered focus."),
    4: ("The Builder", ["discipline", "stability", "practicality"],
        "Reliable and organized. You build things step by step. Watch for rigidity."),
    5: ("The Explorer", ["freedom", "change", "curiosity"],
        "Adaptable and adventurous. You learn through variety. Watch for restlessness."),
    6: ("The Nurturer", ["responsibility", "care", "harmony"],
        "Caring and dependable. You look after people around you. Watch for over-giving."),
    7: ("The Seeker", ["analysis", "introspection", "wisdom"],
        "Thoughtful and private. You look for deeper meaning. Watch for isolation."),
    8: ("The Achiever", ["ambition", "authority", "resilience"],
        "Goal-focused and strong-willed. You aim for results and influence. Watch for overwork."),
    9: ("The Humanitarian", ["compassion", "idealism", "completion"],
        "Generous and idealistic. You care about the bigger picture. Watch for letting go too slowly."),
    11: ("The Intuitive (Master 11)", ["intuition", "inspiration", "sensitivity"],
         "A master number linked with insight and inspiration. It can bring high sensitivity and nervous energy."),
    22: ("The Master Builder (Master 22)", ["vision", "practicality", "large-scale goals"],
         "A master number linked with turning big visions into real results. It can bring heavy pressure."),
    33: ("The Master Teacher (Master 33)", ["service", "compassion", "guidance"],
         "A rare master number linked with healing and guiding others. It can bring a strong sense of duty."),
}

YEAR_THEMES: dict[int, tuple[str, list[str], str]] = {
    1: ("Year of New Beginnings", ["start", "initiative", "independence"],
        "Often associated with fresh starts and taking the first step on new plans."),
    2: ("Year of Patience and Partnership", ["cooperation", "patience", "relationships"],
        "Often associated with slower progress, teamwork and strengthening relationships."),
    3: ("Year of Creativity and Joy", ["creativity", "social life", "expression"],
        "Often associated with self-expression, socializing and creative projects."),
    4: ("Year of Foundation and Hard Work", ["structure", "effort", "planning"],
        "Often associated with building foundations, routines and steady effort."),
    5: ("Year of Change and Freedom", ["change", "travel", "variety"],
        "Often associated with change, new experiences and flexibility."),
    6: ("Year of Home and Responsibility", ["family", "care", "commitment"],
        "Often associated with family, home and caring for others."),
    7: ("Year of Reflection and Learning", ["study", "rest", "inner growth"],
        "Often associated with reflection, learning and time for yourself."),
    8: ("Year of Power and Results", ["career", "money", "achievement"],
        "Often associated with career focus, finances and visible results."),
    9: ("Year of Completion and Release", ["endings", "release", "closure"],
        "Often associated with finishing cycles and letting go before a new start."),
}


def reduce_number(n: int, keep_master: bool = True) -> int:
    """Add the digits until one digit is left. Optionally stop at 11, 22, 33."""
    while n > 9:
        if keep_master and n in MASTER_NUMBERS:
            return n
        n = sum(int(d) for d in str(n))
    return n


def clean_name(name: str) -> str:
    """Keep only A-Z letters. Accents are removed (José -> JOSE)."""
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^A-Z]", "", ascii_name.upper())


def split_name(name: str) -> tuple[str, str, str]:
    """Return (all letters, vowels, consonants). Y is a consonant unless the name has no other vowel."""
    letters = clean_name(name)
    if len(letters) < 2:
        raise ValueError("Please enter your name using English (Latin) letters")
    vowel_set = VOWELS if any(c in VOWELS for c in letters) else VOWELS | {"Y"}
    vowels = "".join(c for c in letters if c in vowel_set)
    consonants = "".join(c for c in letters if c not in vowel_set)
    if not vowels or not consonants:
        raise ValueError("Name must contain at least one vowel and one consonant")
    return letters, vowels, consonants


def _value(letters: str) -> int:
    return sum(LETTER_VALUES[c] for c in letters)


def life_path_number(birth: date) -> int:
    return reduce_number(
        reduce_number(birth.month) + reduce_number(birth.day) + reduce_number(birth.year)
    )


def birthday_number(birth: date) -> int:
    return reduce_number(birth.day)


def personal_year_number(birth: date, year: int) -> int:
    total = (
        reduce_number(birth.month, False)
        + reduce_number(birth.day, False)
        + reduce_number(year, False)
    )
    return reduce_number(total, False)


def _insight(number: int, table: dict[int, tuple[str, list[str], str]]) -> dict:
    title, keywords, summary = table[number]
    return {
        "number": number,
        "is_master": number in MASTER_NUMBERS,
        "title": title,
        "keywords": keywords,
        "summary": summary,
    }


def build_report(full_name: str, birth: date, target_year: int) -> dict:
    letters, vowels, consonants = split_name(full_name)
    return {
        "life_path": _insight(life_path_number(birth), MEANINGS),
        "destiny": _insight(reduce_number(_value(letters)), MEANINGS),
        "soul_urge": _insight(reduce_number(_value(vowels)), MEANINGS),
        "personality": _insight(reduce_number(_value(consonants)), MEANINGS),
        "birthday": _insight(birthday_number(birth), MEANINGS),
        "personal_year": _insight(personal_year_number(birth, target_year), YEAR_THEMES),
        "target_year": target_year,
        "disclaimer": DISCLAIMER,
    }