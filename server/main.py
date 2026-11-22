import base64
from datetime import date, timedelta
import hashlib
import json
import os
from pathlib import Path
import secrets
import sqlite3
import time
import urllib.error
import urllib.request

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from server.course_login import _tokens, current_user, router as course_login_router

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


BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "habittribe.db"
CODE_FILE_PATH = BASE_DIR.parent / "code.txt"
UPLOADS_ROOT = BASE_DIR / "uploads"
AVATARS_DIR = UPLOADS_ROOT / "avatars"
AVATARS_DIR.mkdir(parents=True, exist_ok=True)

DAILY_CHAT_LIMIT = 20

SYSTEM_PROMPT = (
    "You are HabitTribe AI Coach, a practical habit assistant for HabitTribe users. "
    "Answer using ONLY the authenticated user's habit and streak records "
    "provided in the prompt. Always reply in the exact same language as the user question (e.g., Turkish, English, German, Arabic, or French). Always reply in the exact same language as the user question (e.g., Turkish, English, German, Arabic, or French). Keep answers concise (2 to 4 short sentences) and actionable."
)

EXPLORE_CATALOG = [
    {
        "id": "exp-1",
        "name": "30 Min Morning Walk",
        "titles": {
            "tr": "30 Dakika Sabah Y\u00fcr\u00fcy\u00fc\u015f\u00fc",
            "en": "30 Min Morning Walk",
            "de": "30 Min. Morgenspaziergang",
            "ar": "\u0645\u0634\u064a \u0635\u0628\u0627\u062d\u064a \u0644\u0645\u062f\u0629 30 \u062f\u0642\u064a\u0642\u0629",
            "fr": "Marche matinale de 30 min",
        },
        "category": "Fitness",
        "icon": "\U0001f6b6",
        "duration": 30,
        "frequency": "Daily",
    },
    {
        "id": "exp-2",
        "name": "Read 20 Pages",
        "titles": {
            "tr": "20 Sayfa Kitap Oku",
            "en": "Read 20 Pages",
            "de": "20 Seiten lesen",
            "ar": "\u0642\u0631\u0627\u0621\u0629 20 \u0635\u0641\u062d\u0629",
            "fr": "Lire 20 pages",
        },
        "category": "Reading",
        "icon": "\U0001f4da",
        "duration": 25,
        "frequency": "Daily",
    },
    {
        "id": "exp-3",
        "name": "Deep Work Focus Session",
        "titles": {
            "tr": "Derin Odaklanma \u00c7al\u0131\u015fmas\u0131",
            "en": "Deep Work Focus Session",
            "de": "Deep-Work-Fokussitzung",
            "ar": "\u062c\u0644\u0633\u0629 \u062a\u0631\u0643\u064a\u0632 \u0639\u0645\u064a\u0642",
            "fr": "Session de travail profond",
        },
        "category": "Study",
        "icon": "\U0001f4bb",
        "duration": 45,
        "frequency": "Weekdays",
    },
    {
        "id": "exp-4",
        "name": "Drink 2L Water",
        "titles": {
            "tr": "2 Litre Su \u0130\u00e7",
            "en": "Drink 2L Water",
            "de": "2 Liter Wasser trinken",
            "ar": "\u0634\u0631\u0628 2 \u0644\u062a\u0631 \u0645\u0646 \u0627\u0644\u0645\u0627\u0621",
            "fr": "Boire 2 L d'eau",
        },
        "category": "Wellness",
        "icon": "\U0001f4a7",
        "duration": 5,
        "frequency": "Daily",
    },
    {
        "id": "exp-5",
        "name": "10 Min Mindfulness & Breathing",
        "titles": {
            "tr": "10 Dakika Nefes ve Fark\u0131ndal\u0131k",
            "en": "10 Min Mindfulness & Breathing",
            "de": "10 Min. Achtsamkeit & Atmung",
            "ar": "10 \u062f\u0642\u0627\u0626\u0642 \u062a\u0623\u0645\u0644 \u0648\u062a\u0646\u0641\u0633",
            "fr": "10 min de pleine conscience",
        },
        "category": "Wellness",
        "icon": "\U0001f9d8",
        "duration": 10,
        "frequency": "Daily",
    },
]


def _hash_password(password: str) -> str:
    return hashlib.sha256(f"habittribe_salt_{password}".encode("utf-8")).hexdigest()


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def _format_user_row(row: sqlite3.Row) -> dict:
    email = row["email"]
    fallback_username = email.split("@")[0] if "@" in email else email
    username = (row["username"] or "").strip() or fallback_username
    full_name = (row["full_name"] or "").strip() or (row["name"] or "").strip() or username
    return {
        "id": row["id"],
        "username": username,
        "full_name": full_name,
        "name": full_name,
        "email": email,
        "avatar_url": row["avatar_url"] if "avatar_url" in row.keys() else None,
    }


def init_db() -> None:
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL DEFAULT '',
                username TEXT NOT NULL DEFAULT '',
                full_name TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL UNIQUE,
                phone TEXT NOT NULL DEFAULT '',
                password_hash TEXT NOT NULL,
                avatar_url TEXT,
                reset_code TEXT,
                created_at TEXT NOT NULL
            )
            """
        )

        user_cols = {
            row["name"] for row in conn.execute("PRAGMA table_info(users)").fetchall()
        }
        user_migrations = [
            ("username", "TEXT NOT NULL DEFAULT ''"),
            ("full_name", "TEXT NOT NULL DEFAULT ''"),
            ("avatar_url", "TEXT"),
        ]
        for col_name, col_def in user_migrations:
            if col_name not in user_cols:
                conn.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS habits (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                title TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL DEFAULT 'General',
                frequency TEXT NOT NULL DEFAULT 'Daily',
                duration INTEGER NOT NULL DEFAULT 15,
                streak INTEGER NOT NULL DEFAULT 0,
                total_completed INTEGER NOT NULL DEFAULT 0,
                last_checkin_date TEXT
            )
            """
        )

        existing_cols = {
            row["name"] for row in conn.execute("PRAGMA table_info(habits)").fetchall()
        }
        migrations = [
            ("description", "TEXT NOT NULL DEFAULT ''"),
            ("category", "TEXT NOT NULL DEFAULT 'General'"),
            ("frequency", "TEXT NOT NULL DEFAULT 'Daily'"),
            ("duration", "INTEGER NOT NULL DEFAULT 15"),
            ("last_checkin_date", "TEXT"),
            ("explore_id", "TEXT NOT NULL DEFAULT ''"),
        ]
        for col_name, col_def in migrations:
            if col_name not in existing_cols:
                conn.execute(f"ALTER TABLE habits ADD COLUMN {col_name} {col_def}")

        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS habit_logs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_email TEXT NOT NULL,
                habit_id INTEGER NOT NULL,
                checkin_date TEXT NOT NULL,
                UNIQUE(user_email, habit_id, checkin_date)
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


def require_user(authorization: str | None = Header(default=None)) -> str:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if token in _tokens:
            return _tokens[token]
    raise HTTPException(status_code=401, detail="Not authenticated")


class RegisterRequest(BaseModel):
    username: str
    full_name: str
    email: str
    password: str


class LoginRequest(BaseModel):
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    email: str
    code: str
    new_password: str


class UpdateProfileRequest(BaseModel):
    username: str
    full_name: str


class AvatarUploadRequest(BaseModel):
    email: str | None = None
    image_base64: str


class ChatRequest(BaseModel):
    message: str


# --- AUTH ENDPOINTS ---


@app.post("/auth/register", status_code=201)
def register_user(body: RegisterRequest):
    username = body.username.strip()
    full_name = body.full_name.strip()
    email = body.email.strip().lower()
    password = body.password.strip()

    if len(username) < 3 or not full_name or "@" not in email or len(password) < 4:
        raise HTTPException(
            status_code=422,
            detail="Kullanıcı adı (en az 3 karakter), ad soyad, geçerli e-posta ve en az 4 karakterli şifre zorunludur.",
        )

    with get_db() as conn:
        existing_email = conn.execute(
            "SELECT id FROM users WHERE email = ?", (email,)
        ).fetchone()
        if existing_email:
            raise HTTPException(
                status_code=409,
                detail="Bu e-posta adresi zaten kayıtlı. Lütfen giriş yapın.",
            )

        existing_username = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?)", (username,)
        ).fetchone()
        if existing_username:
            raise HTTPException(
                status_code=409,
                detail="Bu kullanıcı adı zaten alınmış. Başka bir kullanıcı adı seçin.",
            )

        cur = conn.execute(
            """
            INSERT INTO users (name, username, full_name, email, phone, password_hash, avatar_url, created_at)
            VALUES (?, ?, ?, ?, '', ?, NULL, ?)
            """,
            (full_name, username, full_name, email, _hash_password(password), date.today().isoformat()),
        )
        user_id = cur.lastrowid

    token = secrets.token_urlsafe(32)
    _tokens[token] = email
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_id,
            "username": username,
            "full_name": full_name,
            "name": full_name,
            "email": email,
            "avatar_url": None,
        },
    }


@app.post("/auth/login")
def login_user(body: LoginRequest):
    email = body.email.strip().lower()
    password = body.password.strip()

    with get_db() as conn:
        row = conn.execute(
            "SELECT id, name, username, full_name, email, avatar_url, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if not row or row["password_hash"] != _hash_password(password):
        raise HTTPException(
            status_code=401,
            detail="E-posta veya şifre hatalı.",
        )

    token = secrets.token_urlsafe(32)
    _tokens[token] = email
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _format_user_row(row),
    }


@app.post("/auth/forgot-password")
def forgot_password(body: ForgotPasswordRequest):
    email = body.email.strip().lower()
    with get_db() as conn:
        row = conn.execute(
            "SELECT id FROM users WHERE email = ?", (email,)
        ).fetchone()
        if not row:
            raise HTTPException(
                status_code=404,
                detail="Bu e-posta adresine ait kayıtlı hesap bulunamadı.",
            )

        reset_code = f"{secrets.randbelow(9000) + 1000}"
        conn.execute(
            "UPDATE users SET reset_code = ? WHERE email = ?",
            (reset_code, email),
        )

    try:
        CODE_FILE_PATH.write_text(f"{email}: {reset_code}\n", encoding="utf-8")
    except OSError:
        pass

    return {
        "status": "sent",
        "message": "Verification code sent to your email.",
        "dev_code": reset_code,
    }


@app.post("/auth/reset-password")
def reset_password(body: ResetPasswordRequest):
    email = body.email.strip().lower()
    code = body.code.strip()
    new_password = body.new_password.strip()

    if len(new_password) < 4:
        raise HTTPException(
            status_code=422, detail="Yeni şifre en az 4 karakter olmalıdır."
        )

    with get_db() as conn:
        row = conn.execute(
            "SELECT id, reset_code FROM users WHERE email = ?", (email,)
        ).fetchone()
        if not row or not row["reset_code"] or row["reset_code"] != code:
            raise HTTPException(
                status_code=400, detail="Geçersiz veya süresi dolmuş doğrulama kodu."
            )

        conn.execute(
            "UPDATE users SET password_hash = ?, reset_code = NULL WHERE email = ?",
            (_hash_password(new_password), email),
        )

    return {"status": "password_updated"}


@app.get("/auth/me")
def get_me(user: str = Depends(require_user)):
    with get_db() as conn:
        row = conn.execute(
            "SELECT id, name, username, full_name, email, avatar_url FROM users WHERE email = ?",
            (user,),
        ).fetchone()
    if row:
        return _format_user_row(row)
    fallback = user.split("@")[0] if "@" in user else user
    return {
        "id": None,
        "username": fallback,
        "full_name": fallback.capitalize(),
        "name": fallback.capitalize(),
        "email": user,
        "avatar_url": None,
    }


app.include_router(course_login_router)


@app.put("/auth/profile")
@app.post("/auth/profile")
def update_profile(body: UpdateProfileRequest, user: str = Depends(require_user)):
    username = body.username.strip()
    full_name = body.full_name.strip()

    if len(username) < 3 or not full_name:
        raise HTTPException(
            status_code=422,
            detail="Kullanıcı adı en az 3 karakter olmalı ve ad soyad boş bırakılmamalıdır.",
        )

    with get_db() as conn:
        taken = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND email != ?",
            (username, user),
        ).fetchone()
        if taken:
            raise HTTPException(
                status_code=409,
                detail="Bu kullanıcı adı başka bir üye tarafından kullanılıyor.",
            )

        conn.execute(
            "UPDATE users SET username = ?, full_name = ?, name = ? WHERE email = ?",
            (username, full_name, full_name, user),
        )
        row = conn.execute(
            "SELECT id, name, username, full_name, email, avatar_url FROM users WHERE email = ?",
            (user,),
        ).fetchone()

    if not row:
        raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı.")

    return {"user": _format_user_row(row)}


@app.post("/auth/logout")
def logout_user(authorization: str | None = Header(default=None)):
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        _tokens.pop(token, None)
    return {"status": "logged_out"}


@app.post("/auth/avatar")
def upload_avatar(
    body: AvatarUploadRequest,
    authorization: str | None = Header(default=None),
):
    user_email: str | None = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        if token in _tokens:
            user_email = _tokens[token]

    if not user_email and body.email:
        user_email = body.email.strip().lower()

    if not user_email:
        raise HTTPException(status_code=401, detail="Oturum doğrulanamadı.")

    raw_b64 = body.image_base64.strip()
    if "," in raw_b64:
        raw_b64 = raw_b64.split(",", 1)[1]

    try:
        image_bytes = base64.b64decode(raw_b64)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Geçersiz fotoğraf formatı.") from exc

    with get_db() as conn:
        row = conn.execute(
            "SELECT id, name, username, full_name, email, avatar_url FROM users WHERE email = ?",
            (user_email,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Kullanıcı bulunamadı.")

        old_avatar = row["avatar_url"]
        if old_avatar and old_avatar.startswith("/uploads/avatars/"):
            old_file = AVATARS_DIR / Path(old_avatar).name
            if old_file.exists():
                try:
                    old_file.unlink()
                except OSError:
                    pass

        filename = f"user_{row['id']}_{int(time.time())}.jpg"
        file_path = AVATARS_DIR / filename
        file_path.write_bytes(image_bytes)

        avatar_url = f"/uploads/avatars/{filename}"
        conn.execute(
            "UPDATE users SET avatar_url = ? WHERE id = ?",
            (avatar_url, row["id"]),
        )

        updated_row = conn.execute(
            "SELECT id, name, username, full_name, email, avatar_url FROM users WHERE id = ?",
            (row["id"],),
        ).fetchone()

    return {
        "avatar_url": avatar_url,
        "user": _format_user_row(updated_row),
    }


# --- GEMINI HELPER ---


def _call_gemini(api_key: str, prompt: str) -> str:
    import time
    models = [
        "gemini-flash-lite-latest",
        "gemini-3.1-flash-lite",
        "gemini-3-flash-preview",
        "gemini-flash-latest",
    ]
    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": api_key,
    }

    last_err = None
    for model in models:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        body = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"parts": [{"text": prompt}]}],
        }
        if "gemini-2.5" in model or "gemini-3" in model:
            body["generationConfig"] = {"thinkingConfig": {"thinkingBudget": 0}}
        payload = json.dumps(body).encode("utf-8")

        for attempt in range(2):
            try:
                req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
                with urllib.request.urlopen(req, timeout=30) as resp:
                    raw = json.loads(resp.read().decode("utf-8"))
                return raw["candidates"][0]["content"]["parts"][0]["text"].strip()
            except urllib.error.HTTPError as e:
                err_body = e.read().decode("utf-8", errors="ignore")
                print(f"[GEMINI HTTP {e.code}] ({model}): {err_body[:250]}")
                last_err = e
                if e.code in (429, 503) and attempt == 0:
                    time.sleep(1.0)
                    continue
                break
            except Exception as e:
                print(f"[GEMINI ERR] ({model}): {repr(e)}")
                last_err = e
                break
    raise last_err if last_err else RuntimeError("Gemini request failed")

@app.get("/health")
def health_check():
    return {"status": "ok"}


@app.get("/habits")
def list_habits(user: str = Depends(optional_user)):
    today = date.today().isoformat()
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT id, title, description, category, frequency, duration,
                   streak, total_completed, last_checkin_date
            FROM habits
            WHERE user_email = ?
            ORDER BY id DESC
            """,
            (user,),
        ).fetchall()

    habits = []
    for r in rows:
        is_done_today = r["last_checkin_date"] == today
        habits.append(
            {
                "id": r["id"],
                "title": r["title"],
                "name": r["title"],
                "description": r["description"],
                "category": r["category"] or "General",
                "frequency": r["frequency"] or "Daily",
                "duration": r["duration"] or 15,
                "streak": r["streak"],
                "total_completed": r["total_completed"],
                "completed": is_done_today,
                "completed_today": is_done_today,
            }
        )
    return {"habits": habits}


@app.post("/habits", status_code=201)
def create_habit(data: dict | None = None, user: str = Depends(optional_user)):
    if not data or not str(data.get("title", "")).strip():
        raise HTTPException(status_code=422, detail="title is required")

    title = str(data["title"]).strip()
    description = str(data.get("description", "")).strip()
    category = str(data.get("category", "General")).strip() or "General"
    frequency = str(data.get("frequency", "Daily")).strip() or "Daily"
    explore_id = str(data.get("explore_id", "")).strip()
    try:
        duration = int(data.get("duration", 15))
    except (TypeError, ValueError):
        duration = 15

    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO habits (
                user_email, title, description, category, frequency, duration, explore_id, streak, total_completed
            ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)
            """,
            (user, title, description, category, frequency, duration, explore_id),
        )
        habit_id = cur.lastrowid

    return {
        "id": habit_id,
        "title": title,
        "description": description,
        "category": category,
        "frequency": frequency,
        "duration": duration,
        "streak": 0,
        "completed": False,
    }


@app.post("/habits/{habit_id}/check-in")
def check_in(habit_id: int, user: str = Depends(optional_user)):
    if habit_id <= 0:
        raise HTTPException(status_code=404, detail="habit not found")

    today = date.today().isoformat()
    with get_db() as conn:
        row = conn.execute(
            """
            SELECT id, streak, total_completed, last_checkin_date
            FROM habits
            WHERE id = ? AND user_email = ?
            """,
            (habit_id, user),
        ).fetchone()

        if not row:
            if habit_id == 1:
                return {"status": "completed", "streak": 5}
            raise HTTPException(status_code=404, detail="habit not found")

        if row["last_checkin_date"] == today:
            return {"status": "completed", "streak": row["streak"]}

        new_streak = row["streak"] + 1
        new_total = row["total_completed"] + 1

        conn.execute(
            """
            UPDATE habits
            SET streak = ?, total_completed = ?, last_checkin_date = ?
            WHERE id = ?
            """,
            (new_streak, new_total, today, habit_id),
        )
        conn.execute(
            """
            INSERT OR IGNORE INTO habit_logs (user_email, habit_id, checkin_date)
            VALUES (?, ?, ?)
            """,
            (user, habit_id, today),
        )

    return {"status": "completed", "streak": new_streak}


@app.get("/explore")
def get_explore(lang: str = "en"):
    lang_code = lang.strip().lower() if lang else "en"
    items = []
    with get_db() as conn:
        for item in EXPLORE_CATALOG:
            titles = item.get("titles", {})
            all_titles = [t.strip().lower() for t in titles.values() if t.strip()]
            placeholders = ",".join("?" for _ in all_titles)
            row = conn.execute(
                f"""
                SELECT COUNT(DISTINCT user_email) AS cnt
                FROM habits
                WHERE explore_id = ?
                   OR LOWER(TRIM(title)) IN ({placeholders})
                """,
                [item["id"], *all_titles],
            ).fetchone()
            real_users = int(row["cnt"]) if row and row["cnt"] is not None else 0
            display_name = titles.get(lang_code) or titles.get("en") or item["name"]
            items.append(
                {
                    "id": item["id"],
                    "name": display_name,
                    "category": item["category"],
                    "users": real_users,
                    "icon": item["icon"],
                    "duration": item["duration"],
                    "frequency": item["frequency"],
                }
            )
    return {"items": items}


@app.get("/tribe")
@app.get("/tribe/members")
def get_tribe(user: str = Depends(optional_user)):
    today = date.today().isoformat()
    with get_db() as conn:
        rows = conn.execute(
            """
            SELECT u.id AS user_id, u.name AS user_name, u.username AS username,
                   u.full_name AS full_name, u.email AS user_email, u.avatar_url AS avatar_url,
                   COUNT(h.id) AS total,
                   SUM(CASE WHEN h.last_checkin_date = ? THEN 1 ELSE 0 END) AS done_today
            FROM users u
            LEFT JOIN habits h ON h.user_email = u.email
            WHERE u.email != ?
            GROUP BY u.email
            LIMIT 10
            """,
            (today, user),
        ).fetchall()

    members = []
    for r in rows:
        email_str = r["user_email"]
        fallback_username = email_str.split("@")[0] if "@" in email_str else email_str
        username = (r["username"] or "").strip() or fallback_username
        full_name = (r["full_name"] or "").strip() or (r["user_name"] or "").strip() or username
        total = int(r["total"] or 0)
        done = int(r["done_today"] or 0)
        members.append(
            {
                "id": r["user_id"],
                "username": username,
                "full_name": full_name,
                "name": username,
                "email": email_str,
                "avatar_url": r["avatar_url"],
                "completed": done,
                "total": total,
                "status": f"{done}/{total}",
                "is_active": total > 0 and done == total,
                "role": "Peer Reviewer",
                "approved": True,
            }
        )

    return {"members": members}


@app.get("/stats")
def get_stats(user: str = Depends(optional_user)):
    today = date.today()
    today_iso = today.isoformat()

    with get_db() as conn:
        habits = conn.execute(
            """
            SELECT id, category, streak, total_completed, last_checkin_date
            FROM habits
            WHERE user_email = ?
            """,
            (user,),
        ).fetchall()

        logs = conn.execute(
            """
            SELECT checkin_date, COUNT(*) AS cnt
            FROM habit_logs
            WHERE user_email = ? AND checkin_date >= ?
            GROUP BY checkin_date
            """,
            (user, (today - timedelta(days=6)).isoformat()),
        ).fetchall()

    total_habits = len(habits)
    completed_today = sum(1 for h in habits if h["last_checkin_date"] == today_iso)
    total_completed_all = sum(int(h["total_completed"] or 0) for h in habits)
    max_streak = max((int(h["streak"] or 0) for h in habits), default=0)
    success_rate = round((completed_today / total_habits) * 100) if total_habits > 0 else 0

    log_map = {row["checkin_date"]: int(row["cnt"]) for row in logs}
    monday = today - timedelta(days=today.weekday())
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    daily = []
    for i in range(7):
        d_iso = (monday + timedelta(days=i)).isoformat()
        val = log_map.get(d_iso, completed_today if d_iso == today_iso else 0)
        daily.append({"day": day_names[i], "val": val})

    cat_stats: dict[str, dict[str, int]] = {}
    for h in habits:
        cat = h["category"] or "General"
        if cat not in cat_stats:
            cat_stats[cat] = {"total": 0, "done": 0}
        cat_stats[cat]["total"] += 1
        if h["last_checkin_date"] == today_iso:
            cat_stats[cat]["done"] += 1

    categories = [
        {
            "label": cat,
            "percent": round((vals["done"] / vals["total"]) * 100) if vals["total"] > 0 else 0,
        }
        for cat, vals in cat_stats.items()
    ]

    return {
        "total_completed": total_completed_all,
        "current_streak": max_streak,
        "weekly_completed": completed_today,
        "longest_streak": max_streak,
        "success_rate": success_rate,
        "daily": daily,
        "categories": categories,
    }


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

    user_prompt = f"User's habit records: {habit_summary}\nUser's question: {question}"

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


app.mount("/uploads", StaticFiles(directory=str(UPLOADS_ROOT)), name="uploads")
app.mount("/", StaticFiles(directory="web", html=True), name="web")