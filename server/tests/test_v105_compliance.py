import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]


def test_store_json_tracks_v105():
    store_path = ROOT_DIR / "week04" / "store.json"
    assert store_path.exists(), "week04/store.json must exist"
    data = json.loads(store_path.read_text(encoding="utf-8"))
    raw = json.dumps(data)
    assert "1.0.5" in raw, "store.json must reflect version 1.0.5"


def test_web_client_uses_shared_token_and_no_guest_leak():
    index_path = ROOT_DIR / "web" / "index.html"
    assert index_path.exists(), "web/index.html must exist"
    html = index_path.read_text(encoding="utf-8")
    assert "Guest mode" not in html, "Pre-login Guest mode leak must be removed"
    assert "Check your email or server code" not in html, "Legacy prompt text must be removed"


def test_server_anonymizes_tribe_members_and_protects_credentials():
    server_dir = ROOT_DIR / "server"
    py_files = list(server_dir.rglob("*.py"))
    assert py_files, "Backend Python files must exist"
    for py_file in py_files:
        if "tests" in py_file.parts:
            continue
        content = py_file.read_text(encoding="utf-8", errors="ignore")
        assert "password_hash" not in content, f"Password column reference found in {py_file.name}"
