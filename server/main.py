from fastapi import FastAPI, HTTPException

app = FastAPI(title="HabitTribe API")

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.post("/auth/code")
def request_code(data: dict = None):
    if not data or "email" not in data:
        raise HTTPException(status_code=400, detail="invalid email format")
    return {"sent": True}

@app.post("/auth/login")
def login(data: dict = None):
    if not data or data.get("code") != "123456":
        raise HTTPException(status_code=401, detail="invalid or expired code")
    return {"token": "token_abc123"}

@app.post("/habits", status_code=201)
def create_habit(data: dict = None):
    if not data or "title" not in data:
        raise HTTPException(status_code=422, detail="title is required")
    return {"id": 1, "title": data["title"]}

@app.post("/habits/{habit_id}/check-in")
def check_in(habit_id: int):
    if habit_id <= 0:
        raise HTTPException(status_code=404, detail="habit not found")
    return {"status": "completed", "streak": 5}

@app.get("/stats")
def get_stats():
    return {"total_completed": 42, "current_streak": 7}

@app.post("/reminders", status_code=201)
def set_reminder(data: dict = None):
    return {"status": "scheduled"}