from datetime import date

import pytest

from app.core.config import settings
from app.models.dream import Dream
from app.models.palm import PalmReading
from app.models.report import Report
from app.services import mailer

V = "/api/v1"
PW = "Passw0rdOK"
CONTENT = {
    "subtitle": "Private subtitle of A",
    "sections": [{"heading": "Section", "paragraphs": ["private paragraph of A"], "bullets": []}],
    "disclaimer": "For reflection only.",
}


INTERPRETATION = {
    "summary": "A short summary of the dream.",
    "themes": ["change"],
    "symbols": [],
    "emotions_reflection": "Some reflection.",
    "reflection_questions": ["What stood out to you?"],
    "safety_note": "",
    "disclaimer": "For reflection only.",
}


@pytest.fixture(autouse=True)
def quiet(monkeypatch):
    monkeypatch.setattr(settings, "email_backend", "console")
    mailer.OUTBOX.clear()
    yield
    mailer.OUTBOX.clear()


def make_user(client, email):
    r = client.post(f"{V}/auth/register", json={"full_name": "Some User", "email": email, "password": PW})
    assert r.status_code == 201, r.text
    body = r.json()
    return body["user"]["id"], {"Authorization": f"Bearer {body['access_token']}"}


@pytest.fixture()
def setup(client):
    a_id, ha = make_user(client, "owner@example.com")
    b_id, hb = make_user(client, "other@example.com")
    with client.testing_session() as db:
        dream = Dream(user_id=a_id, title="private dream of A", description="secret text of A", dream_date=date.today(), interpretation=INTERPRETATION)
        palm = PalmReading(user_id=a_id, hand_side="right", result={})
        report = Report(user_id=a_id, kind="dream", title="private report of A", content=CONTENT)
        db.add_all([dream, palm, report])
        db.commit()
        ids = {"dream": dream.id, "palm": palm.id, "report": report.id}
    return client, ha, hb, ids


def test_other_user_cannot_open_or_delete_dream(setup):
    client, _, hb, ids = setup
    assert client.get(f"{V}/dreams/{ids['dream']}", headers=hb).status_code == 404
    assert client.delete(f"{V}/dreams/{ids['dream']}", headers=hb).status_code == 404
    with client.testing_session() as db:
        assert db.get(Dream, ids["dream"]) is not None


def test_other_user_cannot_open_pdf_or_delete_report(setup):
    client, _, hb, ids = setup
    assert client.get(f"{V}/reports/{ids['report']}", headers=hb).status_code == 404
    assert client.get(f"{V}/reports/{ids['report']}/pdf", headers=hb).status_code == 404
    assert client.delete(f"{V}/reports/{ids['report']}", headers=hb).status_code == 404
    with client.testing_session() as db:
        assert db.get(Report, ids["report"]) is not None


def test_other_user_cannot_make_report_from_someone_elses_source(setup):
    client, _, hb, ids = setup
    assert client.post(f"{V}/reports/dream", json={"source_id": ids["dream"]}, headers=hb).status_code == 404
    assert client.post(f"{V}/reports/palm", json={"source_id": ids["palm"]}, headers=hb).status_code == 404
    assert client.get(f"{V}/reports", headers=hb).json() == []


def test_lists_history_and_export_do_not_leak(setup):
    client, _, hb, ids = setup
    for url in ("/dreams", "/reports", "/history", "/privacy/export"):
        text = client.get(f"{V}{url}", headers=hb).text
        assert ids["dream"] not in text and ids["report"] not in text, url
        for secret in ("private dream of A", "secret text of A", "private report of A", "private paragraph of A"):
            assert secret not in text, f"{secret} leaked in {url}"


def test_delete_my_data_only_removes_own_rows(setup):
    client, _, hb, ids = setup
    r = client.request("DELETE", f"{V}/privacy/data", json={"confirm": "DELETE"}, headers=hb)
    assert r.status_code == 200
    with client.testing_session() as db:
        assert db.get(Dream, ids["dream"]) is not None
        assert db.get(Report, ids["report"]) is not None


def test_owner_can_still_use_own_data(setup):
    client, ha, _, ids = setup
    assert client.get(f"{V}/dreams/{ids['dream']}", headers=ha).status_code == 200
    assert client.get(f"{V}/reports/{ids['report']}", headers=ha).status_code == 200
    pdf = client.get(f"{V}/reports/{ids['report']}/pdf", headers=ha)
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")
    made = client.post(f"{V}/reports/dream", json={"source_id": ids["dream"]}, headers=ha)
    assert made.status_code == 201