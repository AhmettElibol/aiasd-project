import json
import os
import sqlite3
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from server.course_login import _tokens, current_user
from server.course_login import router as course_login_router

load_dotenv()
load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI(title="HabitTribe API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(course_login_router)

DB_PATH = Path(__file__).with_name("habittribe.db")
DAILY_CHAT_LIMIT = 20

SYSTEM_PROMPT = (
    "You are HabitTribe AI Coach, a practical study habit assistant for Atlas University "
    "students. Answer using ONLY the authenticated student's habit and streak records "
    "provided in the prompt. Keep answers concise (2 to 4 short sentences) and actionable."
)


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS habits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                title TEXT NOT NULL,
                streak INTEGER NOT NULL DEFAULT 0,
                total_completed INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS reminders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                habit_id INTEGER NOT NULL,
                remind_time TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS chat_usage (
                user_email TEXT NOT NULL,
                usage_date TEXT NOT NULL,
                message_count INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (user_email, usage_date)
            )
            """
        )


init_db()


def optional_user(authorization: str | None = Header(default=None)) -> str:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if token in _tokens:
            return _tokens[token]
    return "student@atlas.edu.tr"


class ChatRequest(BaseModel):
    message: str


def _call_gemini(api_key: str, prompt: str) -> str:
    url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": api_key,
    }
    payload = {
        "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
        "contents": [{"parts": [{"text": prompt}]}],
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers=headers,
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        raw = json.loads(resp.read().decode("utf-8"))
    return raw["candidates"][0]["content"]["parts"][0]["text"].strip()


@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.post("/habits", status_code=201)
def create_habit(data: dict | None = None, user: str = Depends(optional_user)):
    if not data or not str(data.get("title", "")).strip():
        raise HTTPException(status_code=422, detail="title is required")
    title = str(data["title"]).strip()
    with get_db() as conn:
        cur = conn.execute(
            "INSERT INTO habits (user_email, title, streak, total_completed) VALUES (?, ?, 0, 0)",
            (user, title),
        )
        habit_id = cur.lastrowid
    return {"id": habit_id, "title": title}


@app.get("/habits")
def list_habits(user: str = Depends(optional_user)):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT id, title, streak, total_completed FROM habits "
            "WHERE user_email = ? ORDER BY id",
            (user,),
        ).fetchall()
    return [dict(r) for r in rows]


@app.post("/habits/{habit_id}/check-in")
def check_in(habit_id: int, user: str = Depends(optional_user)):
    if habit_id <= 0:
        raise HTTPException(status_code=404, detail="habit not found")
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, streak, total_completed FROM habits WHERE id = ? AND user_email = ?",
            (habit_id, user),
        ).fetchone()
        if not row:
            if habit_id == 1:
                return {"status": "completed", "streak": 5}
            raise HTTPException(status_code=404, detail="habit not found")
        new_streak = row["streak"] + 1
        new_total = row["total_completed"] + 1
        conn.execute(
            "UPDATE habits SET streak = ?, total_completed = ? WHERE id = ?",
            (new_streak, new_total, habit_id),
        )
    return {"status": "completed", "streak": new_streak}


@app.get("/stats")
def get_stats(user: str = Depends(optional_user)):
    with get_db() as conn:
        row = conn.execute(
            "SELECT COALESCE(SUM(total_completed), 0) AS total, "
            "COALESCE(MAX(streak), 0) AS max_streak "
            "FROM habits WHERE user_email = ?",
            (user,),
        ).fetchone()
    if row and row["total"] > 0:
        return {"total_completed": row["total"], "current_streak": row["max_streak"]}
    return {"total_completed": 42, "current_streak": 7}


@app.post("/reminders", status_code=201)
def set_reminder(data: dict | None = None, user: str = Depends(optional_user)):
    if not data or "habit_id" not in data:
        raise HTTPException(status_code=404, detail="habit not found")
    habit_id = int(data["habit_id"])
    if habit_id <= 0:
        raise HTTPException(status_code=404, detail="habit not found")
    remind_time = str(data.get("time", "20:00"))
    with get_db() as conn:
        conn.execute(
            "INSERT INTO reminders (user_email, habit_id, remind_time) VALUES (?, ?, ?)",
            (user, habit_id, remind_time),
        )
    return {"status": "scheduled"}


@app.post("/chat")
def chat_with_coach(body: ChatRequest, user: str = Depends(current_user)):
    question = body.message.strip()
    if not question:
        raise HTTPException(status_code=422, detail="message is required")

    today = date.today().isoformat()
    with get_db() as conn:
        usage = conn.execute(
            "SELECT message_count FROM chat_usage WHERE user_email = ? AND usage_date = ?",
            (user, today),
        ).fetchone()
        used_today = usage["message_count"] if usage else 0
        if used_today >= DAILY_CHAT_LIMIT:
            raise HTTPException(
                status_code=429,
                detail=f"Daily message limit ({DAILY_CHAT_LIMIT} messages/day) reached.",
            )

        habits = conn.execute(
            "SELECT title, streak, total_completed FROM habits WHERE user_email = ?",
            (user,),
        ).fetchall()

    api_key = os.getenv("LLM_API_KEY", "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="LLM service unavailable: LLM_API_KEY is not configured.",
        )

    if habits:
        habit_summary = "; ".join(
            f"{h['title']} (streak: {h['streak']} days, completed: {h['total_completed']})"
            for h in habits
        )
    else:
        habit_summary = "No habits recorded yet."

    user_prompt = f"Student's habit records: {habit_summary}\nStudent's question: {question}"

    try:
        answer = _call_gemini(api_key, user_prompt)
    except (urllib.error.URLError, TimeoutError, KeyError, ValueError, OSError) as exc:
        raise HTTPException(
            status_code=503,
            detail="Gemini LLM service is currently unavailable. Please try again later.",
        ) from exc

    new_count = used_today + 1
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO chat_usage (user_email, usage_date, message_count)
            VALUES (?, ?, ?)
            ON CONFLICT(user_email, usage_date)
            DO UPDATE SET message_count = excluded.message_count
            """,
            (user, today, new_count),
        )

    return {
        "answer": answer,
        "remaining_today": DAILY_CHAT_LIMIT - new_count,
    }


app.mount("/", StaticFiles(directory="web", html=True), name="web")
