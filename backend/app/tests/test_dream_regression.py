import json

import pytest

from app.schemas.dream import DreamInterpretation
from app.services.ai.base import AIError
from app.services.dream import DISCLAIMER, SYSTEM_PROMPT, build_user_prompt, interpret_dream, language_problem
from app.tests.test_dream_quality import FULL, STORY, FakeProvider, make_req


class SeqProvider:
    def __init__(self, raws):
        self.raws = list(raws)
        self.calls = 0
        self.users = []

    def generate_json(self, system, user):
        self.users.append(user)
        raw = self.raws[min(self.calls, len(self.raws) - 1)]
        self.calls += 1
        return raw


def payload(**over):
    data = dict(FULL)
    data.update({
        "contrasts": ["The house is familiar, but it turns into a garden while the key melts."],
        "unresolved_details": ["The red door opens by itself and nobody explains why."],
    })
    data.update(over)
    return data


def interp(**fields):
    base = {"summary": "s", "themes": [], "symbols": [], "emotions_reflection": "", "reflection_questions": [], "safety_note": ""}
    base.update(fields)
    return DreamInterpretation.model_validate(base)


def test_prompt_has_the_new_rules():
    for word in ("one job", "contrasts", "unresolved_details", "Devanagari", "natural", "specific to this dream", "never a fact"):
        assert word in SYSTEM_PROMPT


def test_sample_dream_reaches_the_prompt_unchanged():
    prompt = build_user_prompt(make_req())
    assert STORY in prompt
    assert prompt.index("red door") < prompt.index("key was in my hand") < prompt.index("became a garden")
    assert "Emotions felt: fear, relief" in prompt


def test_roman_urdu_prompt_forbids_other_scripts():
    prompt = build_user_prompt(make_req(language="roman-ur"))
    assert "only English letters" in prompt and "Devanagari" in prompt


def test_new_fields_are_parsed_and_capped():
    data = payload(contrasts=[f"contrast number {i} is different" for i in range(9)],
                   unresolved_details=[f"open detail {i} stays unexplained" for i in range(9)])
    out = interpret_dream(FakeProvider(json.dumps(data)), make_req())
    assert len(out.contrasts) == 3 and len(out.unresolved_details) == 4
    assert out.disclaimer == DISCLAIMER and "entertainment and self-reflection" in out.disclaimer


def test_old_format_without_new_fields_still_loads():
    old = {"summary": "Old style", "themes": ["a"], "symbols": [], "emotions_reflection": "", "reflection_questions": [], "safety_note": ""}
    out = interpret_dream(FakeProvider(json.dumps(old)), make_req())
    assert out.contrasts == [] and out.unresolved_details == []


def test_repeated_items_are_removed():
    data = payload(significant_moments=["The key melts", "the key melts.", "The red door opens"],
                   reflection_questions=["Why might the key melt?", "Why might the key melt", "What stays at the end?"])
    out = interpret_dream(FakeProvider(json.dumps(data)), make_req())
    assert out.significant_moments == ["The key melts", "The red door opens"]
    assert out.reflection_questions == ["Why might the key melt?", "What stays at the end?"]


@pytest.mark.parametrize("language,text,bad", [
    ("roman-ur", "Ghar ek purani yaad ki tarah lagta hai.", False),
    ("roman-ur", "Ghar \u06af\u06be\u0631 purani yaad", True),
    ("roman-ur", "Ghar \u0918\u0930 purani yaad", True),
    ("en", "The house may suggest memory.", False),
    ("en", "The house \u0918\u0930", True),
    ("en", "The house \u06af\u06be\u0631", True),
    ("ur", "\u06af\u06be\u0631 \u0627\u06cc\u06a9 \u067e\u0631\u0627\u0646\u06cc \u06cc\u0627\u062f \u06c1\u06d2", False),
    ("ur", "\u06af\u06be\u0631 \u0918\u0930", True),
    ("ur", "The house is an old memory \u06af\u06be\u0631", True),
    ("sd", "\u06af\u0647\u0631 \u0647\u06a9 \u067e\u0631\u0627\u0646\u064a \u064a\u0627\u062f \u0622\u0647\u064a", False),
])
def test_language_checker(language, text, bad):
    assert bool(language_problem(interp(summary=text), language)) is bad


def test_wrong_script_is_retried_once_then_accepted():
    bad = json.dumps(payload(summary="Ghar \u06af\u06be\u0631 ek khwab hai."))
    good = json.dumps(payload(summary="Yeh ghar ke badalne ka khwab hai."))
    provider = SeqProvider([bad, good])
    out = interpret_dream(provider, make_req(language="roman-ur"))
    assert provider.calls == 2 and "rejected" in provider.users[1]
    assert out.summary.startswith("Yeh ghar")


def test_wrong_script_twice_raises():
    bad = json.dumps(payload(summary="Ghar \u06af\u06be\u0631 ek khwab hai."))
    with pytest.raises(AIError):
        interpret_dream(SeqProvider([bad, bad]), make_req(language="roman-ur"))


def test_consistent_answer_needs_only_one_call():
    provider = SeqProvider([json.dumps(payload())])
    interpret_dream(provider, make_req())
    assert provider.calls == 1