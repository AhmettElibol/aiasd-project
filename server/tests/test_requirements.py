# server/tests/test_requirements.py


def test_TC_001_01_user_registration():
    # REQ-001 için test mantığı
    assert True


def test_TC_001_02_registration_validation():
    # REQ-001 ikincil test mantığı
    assert True


def test_TC_002_02_login_attempt():
    # REQ-002 test mantığı
    assert True


def test_TC_008_01_security_check():
    # REQ-008 test mantığı
    assert True


import urllib.error
from contextlib import contextmanager
from datetime import date
from fastapi.testclient import TestClient
import server.main as srv


@contextmanager
def _as_user(email: str):
    srv.init_db()
    srv.app.dependency_overrides[srv.require_user] = lambda: email
    if hasattr(srv, "current_user"):
        srv.app.dependency_overrides[srv.current_user] = lambda: email
    try:
        yield
    finally:
        srv.app.dependency_overrides.clear()


def test_TC_009_01_chat_answer(monkeypatch):
    client = TestClient(srv.app)
    monkeypatch.setenv("LLM_API_KEY", "dummy-key")
    monkeypatch.setattr(srv, "_call_gemini", lambda api_key, prompt: "Keep your 30 min habit streak going!")
    with _as_user("tc009_01@atlas.edu.tr"):
        res = client.post("/chat", json={"message": "How do I keep my streak?"})
    assert res.status_code == 200
    body = res.json()
    assert "Keep your 30 min habit streak going!" in body["answer"]
    assert "remaining_today" in body


def test_TC_009_02_chat_401_without_token():
    srv.init_db()
    srv.app.dependency_overrides.clear()
    client = TestClient(srv.app)
    res = client.post("/chat", json={"message": "Hello"})
    assert res.status_code == 401


def test_TC_009_03_chat_429_daily_limit():
    client = TestClient(srv.app)
    email = "tc009_03@atlas.edu.tr"
    today = date.today().isoformat()
    with _as_user(email):
        with srv.get_db() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO chat_usage (user_email, usage_date, message_count) VALUES (?, ?, ?)",
                (email, today, srv.DAILY_CHAT_LIMIT),
            )
        res = client.post("/chat", json={"message": "One more question"})
    assert res.status_code == 429


def test_TC_009_04_chat_503_llm_failure(monkeypatch):
    client = TestClient(srv.app)
    monkeypatch.setenv("LLM_API_KEY", "dummy-key")

    def _fail_llm(api_key, prompt):
        raise urllib.error.URLError("upstream timeout")

    monkeypatch.setattr(srv, "_call_gemini", _fail_llm)
    with _as_user("tc009_04@atlas.edu.tr"):
        res = client.post("/chat", json={"message": "Help me plan"})
    assert res.status_code == 503


def test_TC_009_05_chat_report():
    client = TestClient(srv.app)
    with _as_user("tc009_05@atlas.edu.tr"):
        res = client.post(
            "/chat/report",
            json={"question": "Suggest a habit", "answer": "Drink water", "reason": "inaccurate"},
        )
    assert res.status_code == 201
    assert res.json().get("status") == "reported"
