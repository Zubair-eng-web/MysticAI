import pytest

from app.services.palm.errors import PalmError
from app.services.palm.reading import classify_line
from app.tests.test_palm import analyze, encode, noise, token, use


@pytest.mark.parametrize(
    "extent,ink,expected",
    [(0.80, 0.10, "clear"), (0.45, 0.10, "faint"), (0.10, 0.10, "uncertain"), (0.90, 0.00, "uncertain")],
)
def test_classify_line(extent, ink, expected) -> None:
    assert classify_line(extent, ink) == expected


def test_result_contains_three_lines(client) -> None:
    use()
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 201
    lines = res.json()["result"]["lines"]
    assert [x["key"] for x in lines] == ["heart", "head", "life"]
    for x in lines:
        assert x["status"] in ("clear", "faint", "uncertain")
        assert x["text"]


@pytest.mark.parametrize("error", [PalmError("nope"), RuntimeError("boom")])
def test_line_failure_still_returns_hand_shape(client, monkeypatch, error) -> None:
    def broken(*args, **kwargs):
        raise error

    monkeypatch.setattr("app.services.palm.pipeline.extract_lines", broken)
    use()
    h = token(client)
    res = analyze(client, h, encode(noise()))
    assert res.status_code == 201
    result = res.json()["result"]
    assert result["lines"] == []
    assert result["element"]["key"] == "air"