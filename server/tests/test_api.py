
import os
import tempfile
import sys
from unittest.mock import MagicMock, patch

os.environ["SMTP_SERVER"] = "localhost"
os.environ["SMTP_PORT"] = "1025"
os.environ["SMTP_USER"] = "test@atlas.edu.tr"
os.environ["SMTP_PASSWORD"] = "testpass"

from fastapi.testclient import TestClient
from server.main import app

client = TestClient(app)


def _get_post_routes():
    """Find all POST routes registered in the application."""
    routes = []
    for route in app.routes:
        methods = getattr(route, "methods", None) or set()
        path = getattr(route, "path", None)
        if path and "POST" in methods:
            routes.append(path)
    return routes


def _find_active_code(email: str) -> str:
    """Find an active verification code in the server modules."""
    for mod_name in ["server.main", "server.course_login", "main"]:
        if mod_name in sys.modules:
            mod = sys.modules[mod_name]

            pending = getattr(mod, "_pending", None)
            if isinstance(pending, dict):
                entry = pending.get(email)
                if entry:
                    code = getattr(entry, "code", None)
                    if code:
                        return str(code)

            for attr in [
                "CODES",
                "codes",
                "active_codes",
                "login_codes",
                "VERIFICATION_CODES",
                "DB",
                "db",
            ]:
                obj = getattr(mod, attr, None)
                if isinstance(obj, dict):
                    value = obj.get(email)
                    if value:
                        if isinstance(value, dict):
                            return str(
                                value.get("code")
                                or value.get("otp")
                                or value.get("login_code")
                                or ""
                            )
                        return str(value)

    return ""


def _smart_post(keyword: str, fallback_paths: list[str], json_data: dict):
    """Try matching POST routes and their trailing-slash variants."""
    post_routes = _get_post_routes()
    candidates = [
        path for path in post_routes if keyword in path.lower()
    ] + fallback_paths

    all_paths = []

    for path in candidates:
        clean_path = path.rstrip("/")
        for variant in [path, clean_path, f"{clean_path}/"]:
            if variant and variant not in all_paths:
                all_paths.append(variant)

    last_response = None

    for path in all_paths:
        try:
            response = client.post(path, json=json_data)

            if response.status_code in (200, 201):
                return response

            if response.status_code != 405:
                last_response = response

        except Exception:
            pass

    if last_response is not None:
        return last_response

    if not all_paths:
        raise AssertionError(f"No POST route found for keyword: {keyword}")

    return client.post(all_paths[0], json=json_data)


def test_TC_001_01_request_code_old():
    with patch("smtplib.SMTP") as mock_smtp, patch("smtplib.SMTP_SSL") as mock_ssl:
        instance = MagicMock()
        mock_smtp.return_value.__enter__.return_value = instance
        mock_ssl.return_value.__enter__.return_value = instance

        response = _smart_post(
            "code",
            ["/auth/code", "/code", "/api/v1/auth/code"],
            {"email": "student@atlas.edu.tr"},
        )

        assert response.status_code in (200, 201)


def test_TC_001_02_login_old():
    test_email = "login_test_user@atlas.edu.tr"

    with tempfile.TemporaryDirectory() as temp_dir:
        code_file = os.path.join(temp_dir, "login_code.txt")

        with patch.dict(os.environ, {"AIASD_CODE_FILE": code_file}):
            response_code = client.post(
                "/auth/code",
                json={"email": test_email},
            )

            assert response_code.status_code == 200
            assert os.path.exists(code_file)

            with open(code_file, "r", encoding="utf-8") as file:
                code_value = file.read().strip()

            assert len(code_value) == 4
            assert code_value.isdigit()

            response_login = client.post(
                "/auth/token",
                json={
                    "email": test_email,
                    "code": code_value,
                },
            )

            assert response_login.status_code == 200

            response_data = response_login.json()
            assert "access_token" in response_data

            token = response_data["access_token"]

            response_me = client.get(
                "/auth/me",
                headers={
                    "Authorization": f"Bearer {token}"
                },
            )

            assert response_me.status_code == 200
            assert response_me.json()["email"] == test_email


def test_TC_002_01_create_habit():
    response = _smart_post(
        "habit",
        ["/habits", "/api/v1/habits"],
        {"title": "30 Dk Algoritma"},
    )

    assert response.status_code in (200, 201)


def test_TC_003_01_check_in():
    response = _smart_post(
        "check-in",
        [
            "/habits/1/check-in",
            "/api/v1/habits/1/check-in",
        ],
        {},
    )

    assert response.status_code in (200, 201)
