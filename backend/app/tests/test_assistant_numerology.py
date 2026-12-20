import pytest

from app.tests.test_assistant import ANSWER, chat, token, use

CALC = {
    "action": "tool",
    "tool": "calculate_numerology",
    "args": {"full_name": "John Smith", "birth_date": "1990-07-15", "target_year": 2026},
}


def test_tool_is_listed_in_system_prompt(client) -> None:
    p = use()
    h = token(client)
    chat(client, h, "hi")
    assert "calculate_numerology" in p.calls[0][0]


def test_numerology_tool_returns_numbers(client) -> None:
    p = use([CALC, ANSWER])
    h = token(client)
    res = chat(client, h, "Calculate my numerology: John Smith, 15 July 1990")
    assert res.status_code == 201
    second = p.calls[1][1]
    assert "life_path" in second and "personal_year" in second and "soul_urge" in second
    assert '"error"' not in second


@pytest.mark.parametrize(
    "args",
    [
        {"full_name": "12345", "birth_date": "1990-07-15"},
        {"full_name": "John Smith", "birth_date": "not-a-date"},
        {"full_name": "John Smith", "birth_date": "2999-01-01"},
        {"full_name": "John Smith"},
    ],
)
def test_bad_numerology_args_return_error_to_the_model(client, args) -> None:
    p = use([{"action": "tool", "tool": "calculate_numerology", "args": args}, ANSWER])
    h = token(client)
    assert chat(client, h, "numerology please").status_code == 201
    assert '"error"' in p.calls[1][1]