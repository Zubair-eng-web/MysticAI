from datetime import date

import pytest

from app.models.chat import ChatSession
from app.models.dream import Dream
from app.models.palm import PalmReading
from app.tests.test_assistant import token, user_id
from app.tests.test_palm import analyze as palm_analyze
from app.tests.test_palm import encode, noise
from app.tests.test_palm import use as use_palm

NUM = {"full_name": "John Smith", "birth_date": "1990-07-15", "target_year": 2026}
EMAIL = "chat@example.com"


def add_dream(client, email: str = EMAIL, title: str = "Flying over the sea", summary: str = "A calm flight.") -> str:
    with client.testing_session() as db:
        d = Dream(
            user_id=user_id(db, email), title=title, description="I was flying above the sea at night.", dream_date=date(2026, 1, 1),
            category="lucid",
            interpretation={"summary": summary, "themes": ["freedom"], "symbols": [{"symbol": "sea", "meaning": "emotions"}],
                            "emotions_reflection": "Calm.", "reflection_questions": ["What freed you?"], "safety_note": ""},
        )
        db.add(d)
        db.commit()
        return d.id


def add_palm(client, email: str = EMAIL) -> str:
    with client.testing_session() as db:
        r = PalmReading(
            user_id=user_id(db, email), hand_side="right",
            result={"element": {"title": "Air hand", "summary": "Curious.", "keywords": ["curious"]},
                    "traits": [{"title": "Palm shape: square", "text": "Grounded."}],
                    "lines": [{"title": "Heart line", "status": "clear", "text": "Open."}],
                    "reflection_questions": ["What are you curious about?"]},
        )
        db.add(r)
        db.commit()
        return r.id


def post(client, h, path: str, body: dict):
    return client.post(f"/api/v1/reports/{path}", json=body, headers=h)


def test_requires_login(client) -> None:
    for path in ["/reports", "/history", "/notifications", "/notifications/unread-count"]:
        assert client.get(f"/api/v1{path}").status_code == 401
    assert client.post("/api/v1/reports/numerology", json=NUM).status_code == 401


def test_numerology_report_and_pdf(client) -> None:
    h = token(client)
    res = post(client, h, "numerology", NUM)
    assert res.status_code == 201
    body = res.json()
    assert body["kind"] == "numerology" and "John Smith" in body["title"]
    assert len(body["content"]["sections"]) == 6
    assert "entertainment" in body["content"]["disclaimer"]
    pdf = client.get(f"/api/v1/reports/{body['id']}/pdf", headers=h)
    assert pdf.status_code == 200
    assert pdf.headers["content-type"] == "application/pdf"
    assert pdf.content.startswith(b"%PDF")
    assert "attachment" in pdf.headers["content-disposition"]


def test_bad_numerology_input(client) -> None:
    h = token(client)
    assert post(client, h, "numerology", {**NUM, "full_name": "12345"}).status_code == 422
    assert post(client, h, "numerology", {**NUM, "birth_date": "2999-01-01"}).status_code == 422


def test_dream_report_and_pdf(client) -> None:
    h = token(client)
    did = add_dream(client)
    res = post(client, h, "dream", {"source_id": did})
    assert res.status_code == 201
    body = res.json()
    assert body["kind"] == "dream" and body["title"].startswith("Dream report")
    assert "Your dream" in [s["heading"] for s in body["content"]["sections"]]
    assert client.get(f"/api/v1/reports/{body['id']}/pdf", headers=h).content.startswith(b"%PDF")


def test_pdf_survives_urdu_text_and_markup(client) -> None:
    h = token(client)
    did = add_dream(client, title="A <b>bad</b> & odd <tag>", summary="\u06cc\u06c1 \u0627\u06cc\u06a9 \u062e\u0648\u0627\u0628 \u06c1\u06d2 <i>x</i> & y")
    rid = post(client, h, "dream", {"source_id": did}).json()["id"]
    pdf = client.get(f"/api/v1/reports/{rid}/pdf", headers=h)
    assert pdf.status_code == 200 and pdf.content.startswith(b"%PDF")


def test_palm_report_and_pdf(client) -> None:
    h = token(client)
    pid = add_palm(client)
    res = post(client, h, "palm", {"source_id": pid})
    assert res.status_code == 201
    headings = [s["heading"] for s in res.json()["content"]["sections"]]
    assert "Air hand" in headings and "Palm lines" in headings
    assert client.get(f"/api/v1/reports/{res.json()['id']}/pdf", headers=h).content.startswith(b"%PDF")


def test_cannot_use_other_users_sources_or_reports(client) -> None:
    h1 = token(client, "one@example.com")
    h2 = token(client, "two@example.com")
    did = add_dream(client, "one@example.com")
    pid = add_palm(client, "one@example.com")
    assert post(client, h2, "dream", {"source_id": did}).status_code == 404
    assert post(client, h2, "palm", {"source_id": pid}).status_code == 404
    assert post(client, h2, "dream", {"source_id": "nope"}).status_code == 404
    rid = post(client, h1, "dream", {"source_id": did}).json()["id"]
    assert client.get(f"/api/v1/reports/{rid}", headers=h2).status_code == 404
    assert client.get(f"/api/v1/reports/{rid}/pdf", headers=h2).status_code == 404
    assert client.delete(f"/api/v1/reports/{rid}", headers=h2).status_code == 404
    assert client.get("/api/v1/reports", headers=h2).json() == []


def test_list_and_delete_report(client) -> None:
    h = token(client)
    rid = post(client, h, "numerology", NUM).json()["id"]
    assert [r["id"] for r in client.get("/api/v1/reports", headers=h).json()] == [rid]
    assert client.delete(f"/api/v1/reports/{rid}", headers=h).status_code == 204
    assert client.get(f"/api/v1/reports/{rid}", headers=h).status_code == 404


def test_report_daily_limit(client) -> None:
    h = token(client)
    for _ in range(30):
        assert post(client, h, "numerology", NUM).status_code == 201
    assert post(client, h, "numerology", NUM).status_code == 429


def test_notifications_flow(client) -> None:
    h = token(client)
    post(client, h, "numerology", NUM)
    items = client.get("/api/v1/notifications", headers=h).json()
    assert len(items) == 1 and items[0]["kind"] == "report" and items[0]["is_read"] is False
    assert client.get("/api/v1/notifications/unread-count", headers=h).json() == {"count": 1}
    nid = items[0]["id"]
    assert client.post(f"/api/v1/notifications/{nid}/read", headers=h).json()["is_read"] is True
    assert client.get("/api/v1/notifications/unread-count", headers=h).json() == {"count": 0}
    post(client, h, "numerology", NUM)
    post(client, h, "numerology", NUM)
    assert client.get("/api/v1/notifications/unread-count", headers=h).json() == {"count": 2}
    assert client.post("/api/v1/notifications/read-all", headers=h).status_code == 204
    assert client.get("/api/v1/notifications/unread-count", headers=h).json() == {"count": 0}
    assert client.delete(f"/api/v1/notifications/{nid}", headers=h).status_code == 204
    assert len(client.get("/api/v1/notifications", headers=h).json()) == 2


def test_other_user_cannot_touch_notifications(client) -> None:
    h1 = token(client, "one@example.com")
    h2 = token(client, "two@example.com")
    post(client, h1, "numerology", NUM)
    nid = client.get("/api/v1/notifications", headers=h1).json()[0]["id"]
    assert client.post(f"/api/v1/notifications/{nid}/read", headers=h2).status_code == 404
    assert client.delete(f"/api/v1/notifications/{nid}", headers=h2).status_code == 404
    assert client.get("/api/v1/notifications", headers=h2).json() == []
    assert client.get("/api/v1/notifications/unread-count", headers=h2).json() == {"count": 0}


def test_palm_analysis_creates_notification(client) -> None:
    use_palm()
    h = token(client)
    assert palm_analyze(client, h, encode(noise())).status_code == 201
    kinds = [n["kind"] for n in client.get("/api/v1/notifications", headers=h).json()]
    assert kinds == ["palm"]


def test_history_lists_everything_with_filters_and_search(client) -> None:
    h = token(client)
    add_dream(client, title="Flying over the sea")
    add_palm(client)
    with client.testing_session() as db:
        db.add(ChatSession(user_id=user_id(db, EMAIL), title="Chat about stars"))
        db.commit()
    post(client, h, "numerology", NUM)
    all_items = client.get("/api/v1/history", headers=h).json()
    assert sorted(i["kind"] for i in all_items) == ["chat", "dream", "numerology", "palm"]
    for kind in ["dream", "palm", "chat", "numerology"]:
        got = client.get(f"/api/v1/history?kind={kind}", headers=h).json()
        assert [i["kind"] for i in got] == [kind]
    found = client.get("/api/v1/history?q=flying", headers=h).json()
    assert [i["kind"] for i in found] == ["dream"]
    assert client.get("/api/v1/history?q=zzzzzz", headers=h).json() == []
    assert client.get("/api/v1/history?kind=bogus", headers=h).status_code == 422


def test_history_is_private(client) -> None:
    h1 = token(client, "one@example.com")
    h2 = token(client, "two@example.com")
    add_dream(client, "one@example.com")
    assert len(client.get("/api/v1/history", headers=h1).json()) == 1
    assert client.get("/api/v1/history", headers=h2).json() == []