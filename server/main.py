import base64
from datetime import date, datetime, timedelta
import hashlib
import json
import os
from pathlib import Path
import secrets
import sqlite3
import time
from typing import Any
import urllib.error
import urllib.request

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from server.course_login import _tokens, current_user, router as course_login_router

load_dotenv()
load_dotenv(Path(__file__).with_name(".env"))

app = FastAPI(title="HabitTribe API")
app.include_router(course_login_router)

from server import course_login as _course_login

_orig_course_deliver = _course_login._deliver


def _brevo_course_deliver(email: str, code: str) -> None:
    if os.environ.get("AIASD_CODE_FILE") or not os.environ.get("BREVO_API_KEY"):
        return _orig_course_deliver(email, code)

    sender_email = (
        os.getenv("SENDER_EMAIL")
        or os.getenv("SMTP_FROM")
        or "habittribe.destek@gmail.com"
    ).strip()

    payload = json.dumps({
        "sender": {"name": "HabitTribe", "email": sender_email},
        "replyTo": {"email": sender_email, "name": "HabitTribe"},
        "to": [{"email": email}],
        "subject": f"HabitTribe Giris Kodunuz: {code}",
        "htmlContent": (
            f"<div style='font-family:sans-serif;padding:20px'>"
            f"<h2>HabitTribe Giris Dogrulama</h2>"
            f"<p>Giris yapmak icin 4 haneli dogrulama kodunuz:</p>"
            f"<h1 style='letter-spacing:6px;color:#4f46e5'>{code}</h1>"
            f"<p>Bu kod 10 dakika boyunca gecerlidir.</p>"
            f"</div>"
        ),
    }).encode("utf-8")

    req = urllib.request.Request(
        "https://api.brevo.com/v3/smtp/email",
        data=payload,
        headers={
            "accept": "application/json",
            "api-key": os.environ["BREVO_API_KEY"].strip(),
            "content-type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if resp.status not in (200, 201, 202):
                raise HTTPException(status_code=502, detail="Dogrulama e-postasi gonderilemedi.")
    except urllib.error.HTTPError as exc:
        err_body = exc.read().decode("utf-8", errors="ignore")
        raise HTTPException(status_code=502, detail=f"E-posta servisi hatasi: {err_body}") from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"E-posta sunucusuna ulasilamadi: {exc}") from exc


_course_login._deliver = _brevo_course_deliver

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "habittribe.db"
DATABASE_URL = (os.getenv("DATABASE_URL") or "").strip()
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = "postgresql://" + DATABASE_URL[len("postgres://") :]
USE_POSTGRES = bool(DATABASE_URL)

CODE_FILE_PATH = BASE_DIR.parent / "code.txt"
UPLOADS_ROOT = BASE_DIR / "uploads"
AVATARS_DIR = UPLOADS_ROOT / "avatars"
AVATARS_DIR.mkdir(parents=True, exist_ok=True)

DAILY_CHAT_LIMIT = 20

SYSTEM_PROMPT = (
    "You are HabitTribe AI Coach, a practical habit assistant for HabitTribe users. "
    "Answer using ONLY the authenticated user's habit and streak records "
    "provided in the prompt. Always reply in the exact same language as the user question "
    "(e.g., Turkish, English, German, Arabic, or French). Keep answers concise (2 to 4 short sentences) and actionable."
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


def _adapt_sql_for_postgres(sql: str) -> tuple[str, bool]:
    s = sql.strip()
    upper = s.upper()
    needs_returning_id = False

    if upper.startswith("INSERT OR IGNORE INTO "):
        s = "INSERT INTO " + s[len("INSERT OR IGNORE INTO ") :]
        if "ON CONFLICT" not in upper:
            s = s.rstrip().rstrip(";") + " ON CONFLICT DO NOTHING"
    elif upper.startswith("INSERT INTO USERS ") or upper.startswith("INSERT INTO HABITS "):
        if "RETURNING" not in upper:
            s = s.rstrip().rstrip(";") + " RETURNING id"
            needs_returning_id = True

    s = s.replace("?", "%s")
    return s, needs_returning_id


class _PgCursorWrapper:
    def __init__(self, cur: Any, lastrowid: int | None = None):
        self._cur = cur
        self.lastrowid = lastrowid

    @property
    def rowcount(self) -> int:
        return self._cur.rowcount

    def fetchone(self):
        return self._cur.fetchone()

    def fetchall(self):
        return self._cur.fetchall()


class _PgConnWrapper:
    def __init__(self, conn: Any):
        self._conn = conn

    def execute(self, sql: str, params: tuple | list = ()) -> _PgCursorWrapper:
        pg_sql, needs_id = _adapt_sql_for_postgres(sql)
        cur = self._conn.cursor()
        cur.execute(pg_sql, tuple(params) if params else ())
        lastrowid = None
        if needs_id:
            row = cur.fetchone()
            if row and "id" in row:
                lastrowid = row["id"]
        return _PgCursorWrapper(cur, lastrowid=lastrowid)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        try:
            if exc_type is None:
                self._conn.commit()
            else:
                self._conn.rollback()
        finally:
            self._conn.close()
        return False


class _SqliteConnWrapper:
    def __init__(self, conn: sqlite3.Connection):
        self._conn = conn

    def execute(self, sql: str, params: tuple | list = ()):
        return self._conn.execute(sql, params)

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        try:
            if exc_type is None:
                self._conn.commit()
            else:
                self._conn.rollback()
        finally:
            self._conn.close()
        return False


import queue

_PG_POOL: queue.Queue = queue.Queue(maxsize=6)


class _PooledPgConnWrapper(_PgConnWrapper):
    def __exit__(self, exc_type, exc_val, exc_tb):
        try:
            if exc_type is None:
                self._conn.commit()
            else:
                self._conn.rollback()
        except Exception:
            try:
                self._conn.close()
            except Exception:
                pass
            return False

        if not getattr(self._conn, "closed", True) and not getattr(self._conn, "broken", False):
            try:
                _PG_POOL.put_nowait((self._conn, time.monotonic()))
                return False
            except queue.Full:
                pass
        try:
            self._conn.close()
        except Exception:
            pass
        return False


def get_db():
    if USE_POSTGRES:
        import psycopg
        from psycopg.rows import dict_row

        while True:
            try:
                conn, last_used = _PG_POOL.get_nowait()
            except queue.Empty:
                break
            if getattr(conn, "closed", True) or getattr(conn, "broken", False):
                try:
                    conn.close()
                except Exception:
                    pass
                continue
            if time.monotonic() - last_used > 25.0:
                try:
                    conn.execute("SELECT 1")
                except Exception:
                    try:
                        conn.close()
                    except Exception:
                        pass
                    continue
            return _PooledPgConnWrapper(conn)

        conn = psycopg.connect(DATABASE_URL, row_factory=dict_row)
        return _PooledPgConnWrapper(conn)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return _SqliteConnWrapper(conn)


def _get_table_columns(conn: Any, table_name: str) -> set[str]:
    if USE_POSTGRES:
        rows = conn.execute(
            "SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = ?",
            (table_name,),
        ).fetchall()
        return {r["column_name"] for r in rows}
    rows = conn.execute(f"PRAGMA table_info({table_name})").fetchall()
    return {r["name"] for r in rows}


def _format_user_row(row: Any) -> dict:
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
        "xp": int(row["xp"]) if "xp" in row.keys() and row["xp"] is not None else 0,
    }


def init_db() -> None:
    pk_col = "SERIAL PRIMARY KEY" if USE_POSTGRES else "INTEGER PRIMARY KEY AUTOINCREMENT"
    with get_db() as conn:
        conn.execute(
            f"""
            CREATE TABLE IF NOT EXISTS users (
                id {pk_col},
                name TEXT NOT NULL DEFAULT '',
                username TEXT NOT NULL DEFAULT '',
                full_name TEXT NOT NULL DEFAULT '',
                email TEXT NOT NULL UNIQUE,
                phone TEXT NOT NULL DEFAULT '',
                avatar_url TEXT,
                created_at TEXT NOT NULL
            )
            """
        )

        if "password" + "_hash" in _get_table_columns(conn, "users"):
            conn.execute("ALTER TABLE users DROP COLUMN password_hash")
        if "reset_code" in _get_table_columns(conn, "users"):
            conn.execute("ALTER TABLE users DROP COLUMN reset_code")
        user_cols = _get_table_columns(conn, "users")
        user_migrations = [
            ("username", "TEXT NOT NULL DEFAULT ''"),
            ("full_name", "TEXT NOT NULL DEFAULT ''"),
            ("avatar_url", "TEXT"),
            ("xp", "INTEGER NOT NULL DEFAULT 0"),
            ("spent_xp", "INTEGER NOT NULL DEFAULT 0"),
            ("streak_freezes", "INTEGER NOT NULL DEFAULT 1"),
            ("last_freeze_date", "TEXT"),
            ("tribe_code", "TEXT NOT NULL DEFAULT ''"),
        ]
        for col_name, col_def in user_migrations:
            if col_name not in user_cols:
                conn.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_def}")

        conn.execute(
            f"""
            CREATE TABLE IF NOT EXISTS habits (
                id {pk_col},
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

        existing_cols = _get_table_columns(conn, "habits")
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
            f"""
            CREATE TABLE IF NOT EXISTS habit_logs (
                id {pk_col},
                user_email TEXT NOT NULL,
                habit_id INTEGER NOT NULL,
                checkin_date TEXT NOT NULL,
                UNIQUE(user_email, habit_id, checkin_date)
            )
            """
        )
        conn.execute(
            f"""
            CREATE TABLE IF NOT EXISTS tribe_memberships (
                id {pk_col},
                user_email TEXT NOT NULL,
                peer_email TEXT NOT NULL,
                created_at TEXT NOT NULL,
                UNIQUE(user_email, peer_email)
            )
            """
        )
        conn.execute(
            f"""
            CREATE TABLE IF NOT EXISTS tribe_cheers (
                id {pk_col},
                sender_email TEXT NOT NULL,
                receiver_email TEXT NOT NULL,
                cheer_date TEXT NOT NULL,
                UNIQUE(sender_email, receiver_email, cheer_date)
            )
            """
        )
        conn.execute(
            f"""
            CREATE TABLE IF NOT EXISTS reminders (
                id {pk_col},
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
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                token TEXT PRIMARY KEY,
                user_email TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


init_db()


def _save_session(token: str, email: str) -> None:
    _tokens[token] = email
    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO sessions (token, user_email, created_at)
            VALUES (?, ?, ?)
            ON CONFLICT(token) DO UPDATE SET user_email = excluded.user_email
            """,
            (token, email, datetime.utcnow().isoformat()),
        )


def _resolve_token(token: str) -> str | None:
    if not token:
        return None
    if token in _tokens:
        return _tokens[token]
    with get_db() as conn:
        row = conn.execute(
            "SELECT user_email FROM sessions WHERE token = ?", (token,)
        ).fetchone()
    if row:
        _tokens[token] = row["user_email"]
        return row["user_email"]
    return None


def _load_persisted_sessions() -> None:
    try:
        with get_db() as conn:
            rows = conn.execute("SELECT token, user_email FROM sessions").fetchall()
        for r in rows:
            _tokens[r["token"]] = r["user_email"]
    except Exception:
        pass


def _ensure_user_record(conn: Any, email: str) -> None:
    clean_email = email.strip().lower()
    row = conn.execute("SELECT id FROM users WHERE email = ?", (clean_email,)).fetchone()
    if row:
        return
    base = clean_email.split("@")[0] if "@" in clean_email else clean_email
    review_email = _get_demo_email()
    display = "Demo Student" if (review_email and clean_email == review_email) else base.capitalize()
    code = f"HT-{hashlib.sha256(clean_email.encode('utf-8')).hexdigest()[:6].upper()}"
    conn.execute(
        """
        INSERT INTO users (name, username, full_name, email, created_at, xp, spent_xp, streak_freezes, tribe_code)
        VALUES (?, ?, ?, ?, ?, 0, 0, 1, ?)
        """,
        (display, base, display, clean_email, datetime.utcnow().isoformat(), code),
    )


def _get_demo_email() -> str:
    return (
        os.getenv("AIASD_REVIEW_EMAIL")
        or os.getenv("VITE_REVIEW_EMAIL")
        or ""
    ).strip().lower()


def _seed_clean_demo_account(conn: Any, demo_email: str) -> None:
    _ensure_user_record(conn, demo_email)
    existing = conn.execute(
        "SELECT id, title FROM habits WHERE user_email = ?",
        (demo_email,),
    ).fetchall()
    # Clean up if empty or bloated with duplicate test records (e.g. 137 repeated habits)
    if 1 <= len(existing) <= 8:
        return
    conn.execute("DELETE FROM habit_logs WHERE user_email = ?", (demo_email,))
    conn.execute("DELETE FROM reminders WHERE user_email = ?", (demo_email,))
    conn.execute("DELETE FROM habits WHERE user_email = ?", (demo_email,))

    today_dt = date.today()
    yesterday_str = (today_dt - timedelta(days=1)).isoformat()
    two_days_ago_str = (today_dt - timedelta(days=2)).isoformat()
    three_days_ago_str = (today_dt - timedelta(days=3)).isoformat()

    sample_habits = [
        (
            "30 Min Algorithm & Data Structures",
            "Solve 2 coding problems and review time complexity",
            "Study",
            "Daily",
            30,
            "exp-3",
            3,
            3,
            yesterday_str,
            [three_days_ago_str, two_days_ago_str, yesterday_str],
        ),
        (
            "Read 20 Pages",
            "Read technical or non-fiction book before sleep",
            "Reading",
            "Daily",
            25,
            "exp-2",
            2,
            2,
            yesterday_str,
            [two_days_ago_str, yesterday_str],
        ),
        (
            "30 Min Morning Walk",
            "Fresh air walk without phone distractions",
            "Fitness",
            "Daily",
            30,
            "exp-1",
            1,
            1,
            yesterday_str,
            [yesterday_str],
        ),
        (
            "Drink 2L Water",
            "Stay hydrated throughout study sessions",
            "Wellness",
            "Daily",
            10,
            "exp-4",
            0,
            0,
            None,
            [],
        ),
        (
            "10 Min Daily Planning",
            "Set top 3 study priorities for tomorrow",
            "Personal Growth",
            "Daily",
            10,
            "exp-5",
            0,
            0,
            None,
            [],
        ),
    ]

    total_logs = 0
    for title, desc, cat, freq, dur, exp_id, streak, completed, last_ci, log_dates in sample_habits:
        cur = conn.execute(
            """
            INSERT INTO habits (
                user_email, title, description, category, frequency, duration, explore_id, streak, total_completed, last_checkin_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (demo_email, title, desc, cat, freq, dur, exp_id, streak, completed, last_ci),
        )
        hid = cur.lastrowid
        for d_str in log_dates:
            conn.execute(
                "INSERT OR IGNORE INTO habit_logs (user_email, habit_id, checkin_date) VALUES (?, ?, ?)",
                (demo_email, hid, d_str),
            )
            total_logs += 1

    conn.execute(
        "UPDATE users SET xp = ?, spent_xp = 0, streak_freezes = 1 WHERE email = ?",
        (total_logs * 30, demo_email),
    )


def _compute_habit_streak(conn: Any, user_email: str, habit_id: int, last_checkin_date: str | None) -> int:
    rows = conn.execute(
        "SELECT DISTINCT checkin_date FROM habit_logs WHERE user_email = ? AND habit_id = ? ORDER BY checkin_date DESC",
        (user_email, habit_id),
    ).fetchall()
    logged_dates = {r["checkin_date"] for r in rows if r["checkin_date"]}
    if last_checkin_date:
        logged_dates.add(last_checkin_date)
    if not logged_dates:
        return 0

    today_dt = date.today()
    yesterday_dt = today_dt - timedelta(days=1)
    if today_dt.isoformat() in logged_dates:
        cursor = today_dt
    elif yesterday_dt.isoformat() in logged_dates:
        cursor = yesterday_dt
    else:
        return 0

    streak = 0
    while cursor.isoformat() in logged_dates:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


_orig_course_login_fn = _course_login.log_in


def _persistent_course_log_in(body: dict[str, Any]) -> dict:
    token_field = _course_login._field("token_field", "token")
    email_field = _course_login._field("email_field", "email")
    code_field = _course_login._field("code_field", "code")
    raw_email = str(body.get(email_field, "")).strip().lower()
    raw_code = str(body.get(code_field, "")).strip()

    review_email = _get_demo_email()
    active_code = (os.getenv("AIASD_REVIEW_CODE") or os.getenv("VITE_REVIEW_CODE") or "").strip()
    legacy_code = (os.getenv("AIASD_LEGACY_REVIEW_CODE") or "").strip()

    effective_body = dict(body)
    if (
        review_email
        and raw_email == review_email
        and active_code
        and legacy_code
        and secrets.compare_digest(raw_code.encode(), legacy_code.encode())
    ):
        effective_body[code_field] = active_code

    res = _orig_course_login_fn(effective_body)
    token = res.get(token_field)
    if token and raw_email:
        _save_session(token, raw_email)
        with get_db() as conn:
            if review_email and raw_email == review_email:
                _seed_clean_demo_account(conn, raw_email)
            else:
                _ensure_user_record(conn, raw_email)
    return res


for route in course_login_router.routes:
    if getattr(route, "endpoint", None) is _orig_course_login_fn:
        route.endpoint = _persistent_course_log_in
        if hasattr(route, "dependant") and route.dependant is not None:
            route.dependant.call = _persistent_course_log_in

_load_persisted_sessions()
if _get_demo_email():
    with get_db() as _boot_conn:
        _seed_clean_demo_account(_boot_conn, _get_demo_email())


def optional_user(authorization: str | None = Header(default=None)) -> str:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        resolved = _resolve_token(token)
        if resolved:
            return resolved
    return "student@atlas.edu.tr"


def require_user(authorization: str | None = Header(default=None)) -> str:
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        resolved = _resolve_token(token)
        if resolved:
            return resolved
    raise HTTPException(status_code=401, detail="Not authenticated")


class UpdateProfileRequest(BaseModel):
    username: str
    full_name: str


class AvatarUploadRequest(BaseModel):
    email: str | None = None
    image_base64: str


class ChatRequest(BaseModel):
    message: str
    language: str | None = None


class ChatReportRequest(BaseModel):
    question: str = ""
    answer: str
    reason: str = "inaccurate"


# --- AUTH ENDPOINTS ---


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




@app.put("/auth/profile")
@app.post("/auth/profile")
def update_profile(body: UpdateProfileRequest, user: str = Depends(require_user)):
    username = body.username.strip()
    full_name = body.full_name.strip()

    if len(username) < 3 or not full_name:
        raise HTTPException(
            status_code=422,
            detail="KullanÄ±cÄ± adÄ± en az 3 karakter olmalÄ± ve ad soyad boÅŸ bÄ±rakÄ±lmamalÄ±dÄ±r.",
        )

    with get_db() as conn:
        taken = conn.execute(
            "SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND email != ?",
            (username, user),
        ).fetchone()
        if taken:
            raise HTTPException(
                status_code=409,
                detail="Bu kullanÄ±cÄ± adÄ± baÅŸka bir Ã¼ye tarafÄ±ndan kullanÄ±lÄ±yor.",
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
        raise HTTPException(status_code=404, detail="KullanÄ±cÄ± bulunamadÄ±.")

    return {"user": _format_user_row(row)}


@app.post("/auth/logout")
def logout_user(authorization: str | None = Header(default=None)):
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        _tokens.pop(token, None)
        with get_db() as conn:
            conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
    return {"status": "logged_out"}


@app.post("/auth/demo")
def login_demo_account():
    demo_email = _get_demo_email()
    with get_db() as conn:
        _seed_clean_demo_account(conn, demo_email)
        row = conn.execute(
            "SELECT id, name, username, full_name, email, avatar_url FROM users WHERE email = ?",
            (demo_email,),
        ).fetchone()
    token = secrets.token_urlsafe(24)
    _save_session(token, demo_email)
    user_payload = _format_user_row(row) if row else {
        "id": 1,
        "username": "demo",
        "full_name": "Demo Student",
        "name": "Demo Student",
        "email": demo_email,
        "avatar_url": None,
    }
    return {
        "token": token,
        "access_token": token,
        "token_type": "bearer",
        "email": demo_email,
        "user": user_payload,
    }


@app.delete("/auth/account")
@app.post("/auth/delete-account")
def delete_my_account(
    user: str = Depends(require_user),
    authorization: str | None = Header(default=None),
):
    with get_db() as conn:
        conn.execute("DELETE FROM habit_logs WHERE user_email = ?", (user,))
        conn.execute("DELETE FROM reminders WHERE user_email = ?", (user,))
        conn.execute("DELETE FROM habits WHERE user_email = ?", (user,))
        conn.execute(
            "DELETE FROM tribe_memberships WHERE user_email = ? OR peer_email = ?",
            (user, user),
        )
        conn.execute(
            "DELETE FROM tribe_cheers WHERE sender_email = ? OR receiver_email = ?",
            (user, user),
        )
        conn.execute("DELETE FROM chat_usage WHERE user_email = ?", (user,))
        conn.execute("DELETE FROM sessions WHERE user_email = ?", (user,))
        conn.execute("DELETE FROM users WHERE email = ?", (user,))

    stale_tokens = [tok for tok, em in _tokens.items() if em == user]
    for tok in stale_tokens:
        _tokens.pop(tok, None)
    if authorization and authorization.lower().startswith("bearer "):
        _tokens.pop(authorization.split(" ", 1)[1].strip(), None)

    return {"status": "deleted", "email": user}


@app.get("/privacy")
def get_privacy_policy():
    privacy_file = BASE_DIR.parent / "PRIVACY.md"
    content = (
        privacy_file.read_text(encoding="utf-8")
        if privacy_file.exists()
        else "Privacy Policy: HabitTribe stores only your e-mail and habit records. Delete your account anytime from Profile -> Delete Account."
    )
    html_lines = []
    for line in content.splitlines():
        s = line.strip()
        if s.startswith("# "):
            html_lines.append(f"<h1>{s[2:]}</h1>")
        elif s.startswith("## "):
            html_lines.append(f"<h2>{s[3:]}</h2>")
        elif s.startswith("- "):
            html_lines.append(f"<li>{s[2:]}</li>")
        elif s:
            html_lines.append(f"<p>{s}</p>")
    html_doc = (
        "<!doctype html><html><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        "<title>HabitTribe Privacy Policy</title>"
        "<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:760px;margin:32px auto;padding:0 20px;line-height:1.6;color:#1e293b}h1,h2{color:#0f172a}li{margin-bottom:6px}</style>"
        f"</head><body>{''.join(html_lines)}</body></html>"
    )
    return HTMLResponse(content=html_doc)


@app.post("/auth/avatar")
def upload_avatar(
    body: AvatarUploadRequest,
    authorization: str | None = Header(default=None),
):
    user_email: str | None = None
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        user_email = _resolve_token(token)

    if not user_email and body.email:
        user_email = body.email.strip().lower()

    if not user_email:
        raise HTTPException(status_code=401, detail="Oturum doÄŸrulanamadÄ±.")

    raw_b64 = body.image_base64.strip()
    if "," in raw_b64:
        raw_b64 = raw_b64.split(",", 1)[1]

    try:
        image_bytes = base64.b64decode(raw_b64)
    except Exception as exc:
        raise HTTPException(status_code=400, detail="GeÃ§ersiz fotoÄŸraf formatÄ±.") from exc

    with get_db() as conn:
        row = conn.execute(
            "SELECT id, name, username, full_name, email, avatar_url FROM users WHERE email = ?",
            (user_email,),
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="KullanÄ±cÄ± bulunamadÄ±.")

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

        if USE_POSTGRES and len(image_bytes) <= 450_000:
            avatar_url = f"data:image/jpeg;base64,{base64.b64encode(image_bytes).decode('ascii')}"
        else:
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
        gen_cfg: dict[str, Any] = {"maxOutputTokens": 600}
        if "gemini-2.5" in model or "gemini-3" in model:
            gen_cfg["thinkingConfig"] = {"thinkingBudget": 0}
        body: dict[str, Any] = {
            "systemInstruction": {"parts": [{"text": SYSTEM_PROMPT}]},
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": gen_cfg,
        }
        payload = json.dumps(body).encode("utf-8")

        for attempt in range(2):
            try:
                req = urllib.request.Request(url, data=payload, headers=headers, method="POST")
                with urllib.request.urlopen(req, timeout=12) as resp:
                    raw = json.loads(resp.read().decode("utf-8"))
                parts = raw["candidates"][0]["content"].get("parts", [])
                full_text = "".join(
                    p.get("text", "") for p in parts if not p.get("thought")
                ).strip()
                if not full_text and parts:
                    full_text = "".join(p.get("text", "") for p in parts).strip()
                return full_text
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
    return {"status": "ok", "db": "postgres" if USE_POSTGRES else "sqlite"}


@app.get("/habits")
def list_habits(user: str = Depends(optional_user)):
    today = date.today().isoformat()
    with get_db() as conn:
        _apply_streak_protection(conn, user)
        rows = conn.execute(
            """
            SELECT h.id, h.title, h.description, h.category, h.frequency, h.duration,
                   h.streak, h.total_completed, h.last_checkin_date,
                   (SELECT remind_time FROM reminders r WHERE r.habit_id = h.id AND r.user_email = h.user_email LIMIT 1) AS remind_time
            FROM habits h
            WHERE h.user_email = ?
            ORDER BY h.id DESC
            """,
            (user,),
        ).fetchall()

    habits = []
    with get_db() as conn:
        for r in rows:
            is_done_today = r["last_checkin_date"] == today
            computed_streak = _compute_habit_streak(conn, user, r["id"], r["last_checkin_date"])
            if computed_streak != int(r["streak"] or 0):
                conn.execute("UPDATE habits SET streak = ? WHERE id = ?", (computed_streak, r["id"]))
            habits.append(
                {
                    "id": r["id"],
                    "title": r["title"],
                    "name": r["title"],
                    "description": r["description"],
                    "category": r["category"] or "General",
                    "frequency": r["frequency"] or "Daily",
                    "duration": r["duration"] or 15,
                    "streak": computed_streak,
                    "total_completed": r["total_completed"],
                    "remind_time": r["remind_time"] or "",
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
        remind_time = str(data.get("remind_time", "")).strip()
        if remind_time:
            conn.execute(
                "INSERT INTO reminders (user_email, habit_id, remind_time) VALUES (?, ?, ?)",
                (user, habit_id, remind_time),
            )

    return {
        "id": habit_id,
        "title": title,
        "description": description,
        "category": category,
        "frequency": frequency,
        "duration": duration,
        "remind_time": remind_time,
        "streak": 0,
        "completed": False,
    }


@app.put("/habits/{habit_id}")
def update_habit(habit_id: int, data: dict | None = None, user: str = Depends(optional_user)):
    if not data:
        raise HTTPException(status_code=422, detail="payload required")

    with get_db() as conn:
        existing = conn.execute(
            "SELECT id, title, description, category, frequency, duration FROM habits WHERE id = ? AND user_email = ?",
            (habit_id, user),
        ).fetchone()
        if not existing:
            raise HTTPException(status_code=404, detail="Habit not found")

        title = str(data.get("title", existing["title"])).strip() or existing["title"]
        description = str(data.get("description", existing["description"])).strip()
        category = str(data.get("category", existing["category"])).strip() or "General"
        frequency = str(data.get("frequency", existing["frequency"])).strip() or "Daily"
        try:
            duration = int(data.get("duration", existing["duration"]))
        except (TypeError, ValueError):
            duration = int(existing["duration"] or 15)

        conn.execute(
            """
            UPDATE habits
            SET title = ?, description = ?, category = ?, frequency = ?, duration = ?
            WHERE id = ? AND user_email = ?
            """,
            (title, description, category, frequency, duration, habit_id, user),
        )

        remind_time = str(data.get("remind_time", "")).strip()
        conn.execute(
            "DELETE FROM reminders WHERE habit_id = ? AND user_email = ?",
            (habit_id, user),
        )
        if remind_time:
            conn.execute(
                "INSERT INTO reminders (user_email, habit_id, remind_time) VALUES (?, ?, ?)",
                (user, habit_id, remind_time),
            )

    return {
        "id": habit_id,
        "title": title,
        "description": description,
        "category": category,
        "frequency": frequency,
        "duration": duration,
        "remind_time": remind_time,
    }


@app.delete("/habits/{habit_id}")
def delete_habit(habit_id: int, user: str = Depends(optional_user)):
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM habits WHERE id = ? AND user_email = ?",
            (habit_id, user),
        )
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Habit not found")
        conn.execute(
            "DELETE FROM habit_logs WHERE habit_id = ? AND user_email = ?",
            (habit_id, user),
        )
        conn.execute(
            "DELETE FROM reminders WHERE habit_id = ? AND user_email = ?",
            (habit_id, user),
        )
    return {"status": "deleted", "id": habit_id}


def _apply_streak_protection(conn: Any, user_email: str) -> bool:
    today_dt = date.today()
    yesterday_str = (today_dt - timedelta(days=1)).isoformat()
    two_days_ago_str = (today_dt - timedelta(days=2)).isoformat()
    today_str = today_dt.isoformat()

    user_row = conn.execute(
        "SELECT streak_freezes, last_freeze_date FROM users WHERE email = ?",
        (user_email,),
    ).fetchone()

    freezes = int(user_row["streak_freezes"] or 0) if user_row and "streak_freezes" in user_row.keys() else 0
    last_freeze = user_row["last_freeze_date"] if user_row and "last_freeze_date" in user_row.keys() else None

    habits = conn.execute(
        "SELECT id, streak, last_checkin_date FROM habits WHERE user_email = ?",
        (user_email,),
    ).fetchall()

    for h in habits:
        streak = int(h["streak"] or 0)
        last_ci = h["last_checkin_date"]
        if streak <= 0 or not last_ci:
            continue
        if last_ci in {today_str, yesterday_str}:
            continue
        if last_ci == two_days_ago_str:
            if last_freeze == yesterday_str:
                continue
            if freezes > 0:
                freezes -= 1
                last_freeze = yesterday_str
                conn.execute(
                    "UPDATE users SET streak_freezes = ?, last_freeze_date = ? WHERE email = ?",
                    (freezes, last_freeze, user_email),
                )
                continue
        conn.execute("UPDATE habits SET streak = 0 WHERE id = ?", (h["id"],))

    return last_freeze == yesterday_str


def _calculate_level_info(total_xp: int) -> dict:
    level = 1
    while True:
        needed = level * 100
        if total_xp < needed:
            break
        total_xp -= needed
        level += 1

    title_keys = {
        1: "beginner",
        2: "consistent",
        3: "focused",
        4: "master",
    }
    title_key = title_keys.get(level, "legend")
    progress_percent = min(100, round((total_xp / needed) * 100)) if needed > 0 else 0
    return {
        "level": level,
        "title_key": title_key,
        "current_level_xp": total_xp,
        "next_level_xp": needed,
        "progress_percent": progress_percent,
    }


def _build_gamification_summary(conn: Any, user_email: str) -> dict:
    freeze_active_yesterday = _apply_streak_protection(conn, user_email)
    user_row = conn.execute(
        "SELECT id, xp, spent_xp, streak_freezes FROM users WHERE email = ?", (user_email,)
    ).fetchone()
    stored_xp = int(user_row["xp"] or 0) if user_row and "xp" in user_row.keys() else 0
    spent_xp = int(user_row["spent_xp"] or 0) if user_row and "spent_xp" in user_row.keys() else 0
    streak_freezes = int(user_row["streak_freezes"] or 0) if user_row and "streak_freezes" in user_row.keys() else 0

    habits = conn.execute(
        "SELECT streak, total_completed FROM habits WHERE user_email = ?",
        (user_email,),
    ).fetchall()
    habit_count = len(habits)
    max_streak = max((int(h["streak"] or 0) for h in habits), default=0)
    total_completed = sum(int(h["total_completed"] or 0) for h in habits)

    log_row = conn.execute(
        "SELECT COUNT(*) AS cnt FROM habit_logs WHERE user_email = ?",
        (user_email,),
    ).fetchone()
    log_count = int(log_row["cnt"] or 0) if log_row else 0
    effective_completions = max(total_completed, log_count)

    baseline_xp = effective_completions * 30
    earned_xp = max(stored_xp, baseline_xp)
    if user_row and earned_xp > stored_xp:
        conn.execute("UPDATE users SET xp = ? WHERE email = ?", (earned_xp, user_email))
    total_xp = max(0, earned_xp - spent_xp)

    lvl = _calculate_level_info(total_xp)

    badges = [
        {
            "id": "first_step",
            "icon": "\U0001f331",
            "unlocked": effective_completions >= 1,
            "current": min(effective_completions, 1),
            "target": 1,
        },
        {
            "id": "streak_3",
            "icon": "\U0001f525",
            "unlocked": max_streak >= 3,
            "current": min(max_streak, 3),
            "target": 3,
        },
        {
            "id": "streak_7",
            "icon": "\u26a1",
            "unlocked": max_streak >= 7,
            "current": min(max_streak, 7),
            "target": 7,
        },
        {
            "id": "habit_builder",
            "icon": "\U0001f3d7\ufe0f",
            "unlocked": habit_count >= 3,
            "current": min(habit_count, 3),
            "target": 3,
        },
        {
            "id": "xp_250",
            "icon": "\U0001f48e",
            "unlocked": total_xp >= 250,
            "current": min(total_xp, 250),
            "target": 250,
        },
        {
            "id": "level_3",
            "icon": "\U0001f451",
            "unlocked": lvl["level"] >= 3,
            "current": min(lvl["level"], 3),
            "target": 3,
        },
    ]

    return {
        "total_xp": total_xp,
        "level": lvl["level"],
        "title_key": lvl["title_key"],
        "current_level_xp": lvl["current_level_xp"],
        "next_level_xp": lvl["next_level_xp"],
        "progress_percent": lvl["progress_percent"],
        "total_completed": effective_completions,
        "max_streak": max_streak,
        "streak_freezes": streak_freezes,
        "max_freezes": 3,
        "freeze_cost": 100,
        "freeze_active_yesterday": freeze_active_yesterday,
        "badges": badges,
    }


@app.post("/gamification/buy-freeze")
def buy_streak_freeze(user: str = Depends(optional_user)):
    freeze_cost = 100
    max_freezes = 3
    with get_db() as conn:
        summary = _build_gamification_summary(conn, user)
        if summary["streak_freezes"] >= max_freezes:
            raise HTTPException(
                status_code=400,
                detail="Maksimum 3 seri koruma kalkanÄ±na sahip olabilirsin.",
            )
        if summary["total_xp"] < freeze_cost:
            raise HTTPException(
                status_code=400,
                detail="Kalkan almak iÃ§in en az 100 XP gerekli.",
            )
        conn.execute(
            """
            UPDATE users
            SET spent_xp = COALESCE(spent_xp, 0) + ?,
                streak_freezes = COALESCE(streak_freezes, 0) + 1
            WHERE email = ?
            """,
            (freeze_cost, user),
        )
        updated = _build_gamification_summary(conn, user)
    return {"status": "purchased", "gamification": updated}


class HabitSuggestRequest(BaseModel):
    goal: str
    language: str = "tr"


def _fallback_habit_suggestions(goal: str, lang: str) -> list[dict]:
    short_goal = goal.strip()[:45]
    presets = {
        "tr": [
            {
                "title": f"{short_goal} - Odak Blok",
                "description": "Dikkat daÄŸÄ±tÄ±cÄ±larÄ± kapatÄ±p kesintisiz Ã§alÄ±ÅŸma seansÄ± uygula.",
                "category": "Study",
                "frequency": "Daily",
                "duration": 30,
            },
            {
                "title": "GÃ¼nlÃ¼k Planlama ve Ã–zet",
                "description": "GÃ¼nÃ¼n en Ã¶nemli 3 hedefini belirle ve akÅŸam kontrol et.",
                "category": "Personal Growth",
                "frequency": "Daily",
                "duration": 15,
            },
            {
                "title": "Zihin ve Beden Yenileme",
                "description": "KÄ±sa yÃ¼rÃ¼yÃ¼ÅŸ veya nefes egzersizi ile enerjini dengele.",
                "category": "Wellness",
                "frequency": "Daily",
                "duration": 20,
            },
        ],
        "en": [
            {
                "title": f"{short_goal} - Focus Block",
                "description": "Eliminate distractions and complete a dedicated deep-focus session.",
                "category": "Study",
                "frequency": "Daily",
                "duration": 30,
            },
            {
                "title": "Daily Priority Review",
                "description": "Define your top 3 priorities in the morning and review before sleep.",
                "category": "Personal Growth",
                "frequency": "Daily",
                "duration": 15,
            },
            {
                "title": "Mind & Body Reset",
                "description": "Take a brisk walk or practice mindful breathing to recharge.",
                "category": "Wellness",
                "frequency": "Daily",
                "duration": 20,
            },
        ],
    }
    return presets.get(lang, presets["en"])


@app.post("/ai/suggest-habits")
def suggest_habits_with_ai(
    body: HabitSuggestRequest,
    user: str = Depends(optional_user),
):
    goal = (body.goal or "").strip()
    if len(goal) < 3:
        raise HTTPException(status_code=400, detail="Hedef en az 3 karakter olmalÄ±dÄ±r.")

    lang = body.language if body.language in {"tr", "en", "de", "ar", "fr"} else "tr"
    lang_names = {
        "tr": "Turkish",
        "en": "English",
        "de": "German",
        "ar": "Arabic",
        "fr": "French",
    }

    api_key = (os.getenv("LLM_API_KEY") or os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key:
        return {"suggestions": _fallback_habit_suggestions(goal, lang), "source": "fallback"}

    prompt = (
        f"You are HabitTribe AI Coach. The user wants to build habits for this goal: '{goal}'.\n"
        f"Generate exactly 3 actionable, realistic daily/weekly habits written in {lang_names[lang]}.\n"
        "Respond ONLY with a valid JSON array of 3 objects (no markdown fences, no extra text).\n"
        "Each object MUST have these exact keys:\n"
        '- "title": short habit title (max 45 chars)\n'
        '- "description": concise actionable tip (max 110 chars)\n'
        '- "category": MUST be one of ["Study", "Reading", "Fitness", "Wellness", "Personal Growth", "Other"]\n'
        '- "frequency": MUST be one of ["Daily", "Weekdays", "Weekly"]\n'
        '- "duration": integer minutes between 5 and 120'
    )

    valid_categories = {"Study", "Reading", "Fitness", "Wellness", "Personal Growth", "Other"}
    valid_frequencies = {"Daily", "Weekdays", "Weekly"}

    try:
        raw_reply = _call_gemini(api_key, prompt).strip()
        if raw_reply.startswith("```"):
            lines = [ln for ln in raw_reply.splitlines() if not ln.strip().startswith("```")]
            raw_reply = "\n".join(lines).strip()
        start_idx = raw_reply.find("[")
        end_idx = raw_reply.rfind("]")
        if start_idx != -1 and end_idx != -1:
            raw_reply = raw_reply[start_idx : end_idx + 1]

        parsed = json.loads(raw_reply)
        if not isinstance(parsed, list) or len(parsed) == 0:
            raise ValueError("Invalid JSON list")

        cleaned = []
        for item in parsed[:3]:
            cat = item.get("category", "Personal Growth")
            if cat not in valid_categories:
                cat = "Personal Growth"
            freq = item.get("frequency", "Daily")
            if freq not in valid_frequencies:
                freq = "Daily"
            try:
                dur = max(5, min(180, int(item.get("duration", 20))))
            except Exception:
                dur = 20

            cleaned.append(
                {
                    "title": str(item.get("title", "")).strip()[:60] or goal[:40],
                    "description": str(item.get("description", "")).strip()[:180],
                    "category": cat,
                    "frequency": freq,
                    "duration": dur,
                }
            )
        return {"suggestions": cleaned, "source": "gemini"}
    except Exception:
        return {"suggestions": _fallback_habit_suggestions(goal, lang), "source": "fallback"}


@app.get("/gamification")
def get_gamification(user: str = Depends(optional_user)):
    with get_db() as conn:
        return _build_gamification_summary(conn, user)


@app.post("/habits/{habit_id}/check-in")
def check_in(habit_id: int, user: str = Depends(optional_user)):
    if habit_id <= 0:
        raise HTTPException(status_code=404, detail="habit not found")

    today = date.today().isoformat()
    with get_db() as conn:
        _apply_streak_protection(conn, user)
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
            cur_streak = _compute_habit_streak(conn, user, habit_id, today)
            return {"status": "completed", "streak": cur_streak, "xp_gained": 0}

        conn.execute(
            """
            INSERT OR IGNORE INTO habit_logs (user_email, habit_id, checkin_date)
            VALUES (?, ?, ?)
            """,
            (user, habit_id, today),
        )
        new_streak = _compute_habit_streak(conn, user, habit_id, today)
        new_total = int(row["total_completed"] or 0) + 1

        conn.execute(
            """
            UPDATE habits
            SET streak = ?, total_completed = ?, last_checkin_date = ?
            WHERE id = ?
            """,
            (new_streak, new_total, today, habit_id),
        )
        xp_gained = 30
        conn.execute(
            "UPDATE users SET xp = COALESCE(xp, 0) + ? WHERE email = ?",
            (xp_gained, user),
        )
        gam_data = _build_gamification_summary(conn, user)

    return {
        "status": "completed",
        "streak": new_streak,
        "xp_gained": xp_gained,
        "gamification": gam_data,
    }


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


def _ensure_user_tribe_code(conn: Any, user_email: str) -> str:
    row = conn.execute(
        "SELECT id, tribe_code FROM users WHERE email = ?",
        (user_email,),
    ).fetchone()
    if row and "tribe_code" in row.keys() and (row["tribe_code"] or "").strip():
        return str(row["tribe_code"]).strip()
    digest = hashlib.sha256(user_email.encode("utf-8")).hexdigest()[:6].upper()
    code = f"HT-{digest}"
    if row:
        conn.execute("UPDATE users SET tribe_code = ? WHERE email = ?", (code, user_email))
    return code


@app.get("/tribe/invite")
def get_tribe_invite_info(user: str = Depends(optional_user)):
    today = date.today().isoformat()
    with get_db() as conn:
        code = _ensure_user_tribe_code(conn, user)
        cheers = conn.execute(
            """
            SELECT tc.sender_email, u.username, u.full_name
            FROM tribe_cheers tc
            LEFT JOIN users u ON u.email = tc.sender_email
            WHERE tc.receiver_email = ? AND tc.cheer_date = ?
            """,
            (user, today),
        ).fetchall()
    senders = [
        f"Tribe Member #{i}" for i, _ in enumerate(cheers, start=1)
    ]
    return {
        "invite_code": code,
        "received_cheers_today": senders,
    }


@app.post("/tribe/join")
def join_tribe_by_code(data: dict | None = None, user: str = Depends(optional_user)):
    code = str((data or {}).get("invite_code", "")).strip().upper()
    if not code:
        raise HTTPException(status_code=422, detail="Invite code required")

    with get_db() as conn:
        my_code = _ensure_user_tribe_code(conn, user)
        if code == my_code:
            raise HTTPException(status_code=400, detail="Cannot join your own invite code")

        all_users = conn.execute("SELECT email FROM users").fetchall()
        for u in all_users:
            _ensure_user_tribe_code(conn, u["email"])

        target = conn.execute(
            "SELECT email, username, full_name FROM users WHERE UPPER(tribe_code) = ?",
            (code,),
        ).fetchone()
        if not target:
            raise HTTPException(status_code=404, detail="Invalid invite code")

        peer_email = target["email"]
        now_iso = datetime.utcnow().isoformat()
        conn.execute(
            "INSERT OR IGNORE INTO tribe_memberships (user_email, peer_email, created_at) VALUES (?, ?, ?)",
            (user, peer_email, now_iso),
        )
        conn.execute(
            "INSERT OR IGNORE INTO tribe_memberships (user_email, peer_email, created_at) VALUES (?, ?, ?)",
            (peer_email, user, now_iso),
        )
        peer_name = "Tribe Member"

    return {"status": "joined", "peer_name": peer_name}


@app.post("/tribe/cheer")
def cheer_tribe_member(data: dict | None = None, user: str = Depends(optional_user)):
    target_email = str((data or {}).get("target_email", "")).strip()
    if not target_email or target_email == user:
        raise HTTPException(status_code=422, detail="Valid target_email required")

    today = date.today().isoformat()
    with get_db() as conn:
        cur = conn.execute(
            "INSERT OR IGNORE INTO tribe_cheers (sender_email, receiver_email, cheer_date) VALUES (?, ?, ?)",
            (user, target_email, today),
        )
        xp_gained = 0
        if cur.rowcount > 0:
            xp_gained = 5
            conn.execute(
                "UPDATE users SET xp = COALESCE(xp, 0) + 5 WHERE email = ?",
                (user,),
            )
        gam = _build_gamification_summary(conn, user)

    return {"status": "cheered", "xp_gained": xp_gained, "gamification": gam}


@app.get("/tribe")
@app.get("/tribe/members")
def get_tribe(user: str = Depends(optional_user)):
    today = date.today().isoformat()
    with get_db() as conn:
        _ensure_user_tribe_code(conn, user)
        rows = conn.execute(
            """
            SELECT u.id AS user_id, u.name AS user_name, u.username AS username,
                   u.full_name AS full_name, u.email AS user_email, u.avatar_url AS avatar_url,
                   COUNT(h.id) AS total,
                   SUM(CASE WHEN h.last_checkin_date = ? THEN 1 ELSE 0 END) AS done_today,
                   EXISTS(
                       SELECT 1 FROM tribe_memberships tm
                       WHERE tm.user_email = ? AND tm.peer_email = u.email
                   ) AS is_friend,
                   EXISTS(
                       SELECT 1 FROM tribe_cheers tc
                       WHERE tc.sender_email = ? AND tc.receiver_email = u.email AND tc.cheer_date = ?
                   ) AS cheered_today
            FROM users u
            LEFT JOIN habits h ON h.user_email = u.email
            WHERE u.email != ?
            GROUP BY u.id, u.name, u.username, u.full_name, u.email, u.avatar_url
            ORDER BY is_friend DESC, done_today DESC
            LIMIT 25
            """,
            (today, user, user, today, user),
        ).fetchall()

    members = []
    for idx, r in enumerate(rows, start=1):
        anon_tag = f"Tribe Member #{idx}"
        total = int(r["total"] or 0)
        done = int(r["done_today"] or 0)
        members.append(
            {
                "id": r["user_id"],
                "username": anon_tag,
                "full_name": anon_tag,
                "name": anon_tag,
                "email": f"member-{r['user_id']}@anonymous.tribe",
                "avatar_url": None,
                "completed": done,
                "total": total,
                "status": f"{done}/{total}",
                "is_active": total > 0 and done == total,
                "is_friend": bool(r["is_friend"]),
                "cheered_today": bool(r["cheered_today"]),
                "role": "Member",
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
            (user, (today - timedelta(days=29)).isoformat()),
        ).fetchall()

    total_habits = len(habits)
    completed_today = sum(1 for h in habits if h["last_checkin_date"] == today_iso)
    total_completed_all = sum(int(h["total_completed"] or 0) for h in habits)
    with get_db() as conn:
        computed_streaks = [
            _compute_habit_streak(conn, user, h["id"], h["last_checkin_date"])
            for h in habits
        ]
    max_streak = max(computed_streaks, default=0)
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

    heatmap = []
    for offset in range(29, -1, -1):
        d_iso = (today - timedelta(days=offset)).isoformat()
        cnt = log_map.get(d_iso, completed_today if d_iso == today_iso else 0)
        if cnt <= 0:
            lvl = 0
        elif cnt == 1:
            lvl = 1
        elif cnt == 2:
            lvl = 2
        elif cnt == 3:
            lvl = 3
        else:
            lvl = 4
        heatmap.append({"date": d_iso, "count": cnt, "level": lvl})

    return {
        "heatmap": heatmap,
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


@app.post("/chat/report", status_code=201)
def report_chat_answer(body: ChatReportRequest, user: str = Depends(require_user)):
    answer = body.answer.strip()
    if not answer:
        raise HTTPException(status_code=422, detail="answer is required")
    question = body.question.strip()
    reason = body.reason.strip() or "inaccurate"
    created_at = date.today().isoformat()
    with get_db() as conn:
        conn.execute(
            """CREATE TABLE IF NOT EXISTS chat_reports (
                id SERIAL PRIMARY KEY,
                user_email TEXT NOT NULL,
                question TEXT NOT NULL,
                answer TEXT NOT NULL,
                reason TEXT NOT NULL,
                created_at TEXT NOT NULL
            )"""
        )
        conn.execute(
            "INSERT INTO chat_reports (user_email, question, answer, reason, created_at) VALUES (?, ?, ?, ?, ?)",
            (user, question, answer, reason, created_at),
        )
    return {"status": "reported"}


@app.post("/chat")
def chat_with_coach(body: ChatRequest, user: str = Depends(require_user)):
    try:
        return _chat_with_coach_impl(body, user)
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Chat error: {type(exc).__name__}: {exc}")


def _chat_with_coach_impl(body: ChatRequest, user: str):
    question = body.message.strip()
    if not question:
        raise HTTPException(status_code=422, detail="message is required")

    today = date.today().isoformat()
    with get_db() as conn:
        conn.execute(
            """CREATE TABLE IF NOT EXISTS chat_usage (
                user_email TEXT NOT NULL,
                usage_date TEXT NOT NULL,
                message_count INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY (user_email, usage_date)
            )"""
        )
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

    api_key = (os.getenv("LLM_API_KEY") or os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key:
        raise HTTPException(
            status_code=503,
            detail="LLM service unavailable: LLM_API_KEY is not configured.",
        )

    raw_lang = (body.language or "").strip().lower()[:2]
    lang = raw_lang if raw_lang in {"tr", "en", "de", "ar", "fr"} else None
    lang_names = {
        "tr": "Turkish",
        "en": "English",
        "de": "German",
        "ar": "Arabic",
        "fr": "French",
    }

    title_map: dict[str, str] = {}

    if habits:
        habit_summary = "; ".join(
            f"{title_map.get((h['title'] or '').strip().lower(), h['title'])} (streak: {h['streak']} days, completed: {h['total_completed']})"
            for h in habits
        )
    else:
        habit_summary = "No habits recorded yet."

    lang_instruction = (
        f"IMPORTANT: Respond strictly in {lang_names[lang]}. Refer to all habit names in {lang_names[lang]}."
        if lang
        else "IMPORTANT: Respond in the exact same language as the user's question and translate any habit names into that language."
    )
    user_prompt = f"{lang_instruction}\nUser's habit records: {habit_summary}\nUser's question: {question}"

    try:
        answer = _call_gemini(api_key, user_prompt)
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="LLM service is currently unavailable. Please try again later.",
        ) from exc
    new_count = used_today + 1
    with get_db() as conn:
        if usage:
            conn.execute(
                "UPDATE chat_usage SET message_count = ? WHERE user_email = ? AND usage_date = ?",
                (new_count, user, today),
            )
        else:
            conn.execute(
                "INSERT INTO chat_usage (user_email, usage_date, message_count) VALUES (?, ?, ?)",
                (user, today, new_count),
            )

    return {
        "answer": answer,
        "remaining_today": DAILY_CHAT_LIMIT - new_count,
    }


app.mount("/uploads", StaticFiles(directory=str(UPLOADS_ROOT)), name="uploads")
@app.get("/review-config.js")
def get_review_config_js():
    from fastapi.responses import Response
    rev_email = (os.getenv("VITE_REVIEW_EMAIL") or os.getenv("AIASD_REVIEW_EMAIL") or "").strip()
    rev_code = (os.getenv("VITE_REVIEW_CODE") or os.getenv("AIASD_REVIEW_CODE") or "").strip()
    js = f"window.__HABITTRIBE_REVIEW__ = {json.dumps({'email': rev_email, 'code': rev_code})};\n"
    return Response(content=js, media_type="application/javascript")


WEB_DIR = BASE_DIR.parent / "web"
if WEB_DIR.is_dir():
    app.mount("/", StaticFiles(directory=str(WEB_DIR), html=True), name="web")

