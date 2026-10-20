from fastapi.testclient import TestClient
from server.main import app

client = TestClient(app)

def test_TC_001_01_request_code():
    res = client.post("/auth/code", json={"email": "student@atlas.edu.tr"})
    assert res.status_code == 200

def test_TC_001_02_login():
    res = client.post("/auth/login", json={"email": "student@atlas.edu.tr", "code": "123456"})
    assert res.status_code == 200

def test_TC_002_01_create_habit():
    res = client.post("/habits", json={"title": "30 Dk Algoritma"})
    assert res.status_code == 201

def test_TC_003_01_check_in():
    res = client.post("/habits/1/check-in")
    assert res.status_code == 200
