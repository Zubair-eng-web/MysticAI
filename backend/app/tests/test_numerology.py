from datetime import date

import pytest

from app.services.numerology import (
    birthday_number,
    build_report,
    clean_name,
    life_path_number,
    personal_year_number,
    reduce_number,
    split_name,
)


@pytest.mark.parametrize(
    "value,expected",
    [(5, 5), (10, 1), (19, 1), (29, 11), (22, 22), (39, 3), (44, 8), (99, 9)],
)
def test_reduce_keeps_master_numbers(value: int, expected: int) -> None:
    assert reduce_number(value) == expected


def test_reduce_without_master() -> None:
    assert reduce_number(11, keep_master=False) == 2
    assert reduce_number(22, keep_master=False) == 4


def test_life_path() -> None:
    assert life_path_number(date(1990, 7, 15)) == 5
    assert life_path_number(date(1980, 1, 1)) == 11
    assert life_path_number(date(1980, 4, 9)) == 22


def test_birthday_number() -> None:
    assert birthday_number(date(1990, 7, 15)) == 6
    assert birthday_number(date(1990, 7, 11)) == 11
    assert birthday_number(date(1990, 7, 22)) == 22


def test_personal_year() -> None:
    assert personal_year_number(date(1990, 7, 15), 2026) == 5
    assert personal_year_number(date(1990, 7, 15), 2027) == 6


def test_clean_name_removes_accents_and_symbols() -> None:
    assert clean_name("José O'Neil-Smith") == "JOSEONEILSMITH"


def test_split_name_rules() -> None:
    letters, vowels, consonants = split_name("Lynn")
    assert vowels == "Y" and consonants == "LNN"
    with pytest.raises(ValueError):
        split_name("محمد")
    with pytest.raises(ValueError):
        split_name("Io")


def test_full_report_john_smith() -> None:
    r = build_report("John Smith", date(1990, 7, 15), 2026)
    assert r["life_path"]["number"] == 5
    assert r["destiny"]["number"] == 8
    assert r["soul_urge"]["number"] == 6
    assert r["personality"]["number"] == 11
    assert r["personality"]["is_master"] is True
    assert r["birthday"]["number"] == 6
    assert r["personal_year"]["number"] == 5
    assert "entertainment" in r["disclaimer"]


def register_token(client, email: str = "num@example.com") -> str:
    res = client.post(
        "/api/v1/auth/register",
        json={"full_name": "Num Tester", "email": email, "password": "Passw0rd123"},
    )
    assert res.status_code == 201
    return res.json()["access_token"]


PAYLOAD = {"full_name": "John Smith", "birth_date": "1990-07-15", "target_year": 2026}


def test_api_requires_login(client) -> None:
    assert client.post("/api/v1/numerology/calculate", json=PAYLOAD).status_code == 401


def test_api_calculate_ok(client) -> None:
    token = register_token(client)
    res = client.post(
        "/api/v1/numerology/calculate",
        json=PAYLOAD,
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["life_path"]["number"] == 5
    assert data["destiny"]["number"] == 8
    assert data["target_year"] == 2026


def test_api_rejects_bad_input(client) -> None:
    token = register_token(client)
    headers = {"Authorization": f"Bearer {token}"}
    bad_name = {**PAYLOAD, "full_name": "محمد"}
    future = {**PAYLOAD, "birth_date": "2999-01-01"}
    assert client.post("/api/v1/numerology/calculate", json=bad_name, headers=headers).status_code == 422
    assert client.post("/api/v1/numerology/calculate", json=future, headers=headers).status_code == 422