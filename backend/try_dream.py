"""Real check of Dream AI quality with the real AI. Needs GEMINI_API_KEY in backend/.env. Uses 1 to 2 AI calls per language.
Run from backend/ with the venv active:
    python try_dream.py                      (sample dream, English)
    python try_dream.py roman-ur ur sd       (other languages)
    python try_dream.py roman-ur D:\\path\\dream.txt   (your own dream text from a file)
"""
import re
import sys
import traceback
from datetime import date

from app.api.ai_deps import get_ai_provider
from app.schemas.dream import DreamRequest
from app.services.dream import interpret_dream, language_problem

STORY = "I was walking in an old house. A red door opened by itself and a key was in my hand. At the end the key melted and the house became a garden."


def words(text):
    return set(re.findall(r"\w+", text.lower()))


def overlap(a, b):
    wa, wb = words(a), words(b)
    return len(wa & wb) / len(wa | wb) if wa and wb else 0.0


try:
    args = sys.argv[1:]
    story = STORY
    for a in list(args):
        if a.lower().endswith(".txt"):
            story = open(a, encoding="utf-8").read().strip()
            args.remove(a)
    provider = get_ai_provider()
    for lang in args or ["en"]:
        req = DreamRequest(title="Check dream", description=story, dream_date=date.today(), emotions=None, language=lang)
        out = interpret_dream(provider, req)
        print("\n" + "=" * 70 + f"\nLANGUAGE: {lang}   language problem: {language_problem(out, lang) or 'none'}\n" + "=" * 70)
        for key in ("summary", "detailed_interpretation", "symbol_relationships", "ending_analysis", "emotions_reflection"):
            print(f"\n[{key}]\n{getattr(out, key)}")
        print("\n[dream_flow]", out.dream_flow.model_dump())
        for key in ("significant_moments", "themes", "contrasts", "unresolved_details", "reflection_questions"):
            print(f"\n[{key}]")
            for item in getattr(out, key):
                print(" -", item)
        print("\n[theme_details]")
        for t in out.theme_details:
            print(f" - {t.theme}: {t.why}")
        print("\n[symbols]")
        for s in out.symbols:
            print(f" - {s.symbol}: {s.meaning}")
        parts = {"summary": out.summary, "interpretation": out.detailed_interpretation, "symbols": " ".join(s.meaning for s in out.symbols), "ending": out.ending_analysis}
        names = list(parts)
        print("\n[word overlap between sections, 0 = different, 1 = identical; above 0.35 means repetition]")
        for i in range(len(names)):
            for j in range(i + 1, len(names)):
                print(f" {names[i]} / {names[j]}: {overlap(parts[names[i]], parts[names[j]]):.2f}")
except Exception:
    traceback.print_exc()