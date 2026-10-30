from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from server.course_login import router as course_login_router

app = FastAPI(title="HabitTribe API")

# Dersin hazır giriş sistemini uygulamaya bağlıyoruz
app.include_router(course_login_router)

@app.get("/health")
def health_check():
    return {"status": "ok"}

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

# Kök dizindeki web/ klasörünü frontend sayfalarını sunmak üzere bağlıyoruz
app.mount("/", StaticFiles(directory="web", html=True), name="web")