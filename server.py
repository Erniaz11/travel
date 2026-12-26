#!/usr/bin/env python3
"""Backend for Kyrgyzstan Travel (stdlib only: http.server + sqlite3).

Run:
    python server.py
    python server.py --host 0.0.0.0 --port 8000

Environment variables:
    PORT, HOST, ADMIN_KEY, ADMIN_KEY_FILE, TRAVEL_DB
"""

from __future__ import annotations

import argparse
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import sys
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DEFAULT_DB = DATA_DIR / "travel.db"
DEFAULT_KEY_FILE = DATA_DIR / "admin.key"

STATUSES = ("new", "in progress", "confirmed", "cancelled")
MAX_BODY = 1024 * 1024  # 1 MB

# Mirror of the frontend's initial tour list (static/js/app.js:T)
DEFAULT_TOURS = [
    ["Ala-Kul Lake Trek", "Issyk-Kul", "Trekking", 4, 680, "Challenging"],
    ["Naryn Nomad Horse Trek", "Naryn", "Horse riding", 5, 520, "Moderate"],
    ["Silk Road Caravan Journey", "Naryn", "Culture", 7, 890, "Light"],
    ["Jeti-Oguz Red Rocks Hike", "Issyk-Kul", "Trekking", 2, 180, "Easy"],
    ["Lenin Peak Expedition", "Osh", "Mountaineering", 18, 4200, "Extreme"],
    ["Issyk-Kul Bike Tour", "Issyk-Kul", "Cycling", 6, 750, "Moderate"],
]

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")

DB_PATH: Path
KEY_FILE: Path
ADMIN_KEY: str
WRITE_LOCK = threading.Lock()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")


def setup() -> None:
    global DB_PATH, KEY_FILE, ADMIN_KEY
    DB_PATH = Path(os.environ.get("TRAVEL_DB", DEFAULT_DB)).expanduser().resolve()
    KEY_FILE = Path(os.environ.get("ADMIN_KEY_FILE", DEFAULT_KEY_FILE)).expanduser().resolve()
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    KEY_FILE.parent.mkdir(parents=True, exist_ok=True)

    env_key = os.environ.get("ADMIN_KEY", "").strip()
    if env_key:
        ADMIN_KEY = env_key
    elif KEY_FILE.is_file():
        ADMIN_KEY = KEY_FILE.read_text(encoding="utf-8").strip()
    else:
        ADMIN_KEY = secrets.token_hex(32)
        KEY_FILE.write_text(ADMIN_KEY + "\n", encoding="utf-8")

    init_db()


@contextmanager
def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with WRITE_LOCK, db() as conn:
        conn.execute("PRAGMA journal_mode = WAL")
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS tours (
                position INTEGER PRIMARY KEY,
                name TEXT NOT NULL,
                region TEXT NOT NULL,
                activity TEXT NOT NULL,
                days INTEGER NOT NULL,
                price REAL NOT NULL,
                difficulty TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS requests (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item TEXT NOT NULL,
                name TEXT NOT NULL,
                contact TEXT NOT NULL,
                date TEXT NOT NULL DEFAULT '',
                guests INTEGER NOT NULL DEFAULT 1,
                status TEXT NOT NULL DEFAULT 'new',
                created TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
            """
        )
        if conn.execute("SELECT COUNT(*) FROM tours").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO tours (position, name, region, activity, days, price, difficulty) "
                "VALUES (?, ?, ?, ?, ?, ?, ?)",
                [(i, *row) for i, row in enumerate(DEFAULT_TOURS)],
            )


def get_tours() -> list[list]:
    with db() as conn:
        rows = conn.execute(
            "SELECT name, region, activity, days, price, difficulty FROM tours ORDER BY position"
        ).fetchall()
    result = []
    for r in rows:
        price = r["price"]
        result.append([
            r["name"], r["region"], r["activity"], r["days"],
            int(price) if float(price).is_integer() else price,
            r["difficulty"],
        ])
    return result


def save_tours(data: object) -> int:
    if not isinstance(data, list):
        raise ValueError("Туры должны быть массивом: [[название, регион, активность, дни, цена, сложность], ...]")
    if len(data) > 500:
        raise ValueError("Слишком много туров (максимум 500)")

    cleaned = []
    for i, row in enumerate(data):
        if not isinstance(row, (list, tuple)) or len(row) != 6:
            raise ValueError(f"Тур #{i + 1}: ожидается 6 полей [название, регион, активность, дни, цена, сложность]")
        name, region, activity, days, price, difficulty = row
        if not isinstance(name, str) or not name.strip():
            raise ValueError(f"Тур #{i + 1}: пустое название")
        if not isinstance(region, str) or not region.strip():
            raise ValueError(f"Тур #{i + 1}: пустой регион")
        try:
            days_i = int(days)
            price_f = float(price)
        except (TypeError, ValueError):
            raise ValueError(f"Тур #{i + 1}: дни и цена должны быть числами")
        if days_i < 1 or days_i > 365:
            raise ValueError(f"Тур #{i + 1}: дни должны быть от 1 до 365")
        if price_f < 0 or price_f > 10_000_000:
            raise ValueError(f"Тур #{i + 1}: некорректная цена")
        cleaned.append((
            name.strip()[:200],
            region.strip()[:120],
            str(activity or "").strip()[:120],
            days_i,
            price_f,
            str(difficulty or "").strip()[:80],
        ))

    with WRITE_LOCK, db() as conn:
        conn.execute("DELETE FROM tours")
        conn.executemany(
            "INSERT INTO tours (position, name, region, activity, days, price, difficulty) "
            "VALUES (?, ?, ?, ?, ?, ?, ?)",
            [(i, *row) for i, row in enumerate(cleaned)],
        )
    return len(cleaned)


def get_requests() -> list[dict]:
    # Ascending by id: frontend admin.js calls all.reverse() to show newest first.
    with db() as conn:
        rows = conn.execute("SELECT * FROM requests ORDER BY id ASC").fetchall()
    return [dict(r) for r in rows]


def create_request(payload: object) -> dict:
    if not isinstance(payload, dict):
        raise ValueError("Ожидается JSON-объект")

    def txt(key: str, limit: int = 300) -> str:
        val = payload.get(key)
        return str(val).strip()[:limit] if val is not None else ""

    name = txt("name", 120)
    contact = txt("contact", 200)
    if not name:
        raise ValueError("Укажите имя")
    if not contact:
        raise ValueError("Укажите телефон или email")

    item = txt("item", 200) or "Question"
    date = txt("date", 32)
    if date and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        date = ""

    try:
        guests = int(payload.get("guests", 1))
    except (TypeError, ValueError):
        guests = 1
    guests = max(1, min(12, guests))

    created = now_iso()
    with WRITE_LOCK, db() as conn:
        cur = conn.execute(
            "INSERT INTO requests (item, name, contact, date, guests, status, created) "
            "VALUES (?, ?, ?, ?, ?, 'new', ?)",
            (item, name, contact, date, guests, created),
        )
        row = conn.execute("SELECT * FROM requests WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


def update_status(req_id: int, payload: object) -> dict | None:
    if not isinstance(payload, dict):
        raise ValueError("Ожидается JSON-объект")
    status = payload.get("status")
    if status not in STATUSES:
        raise ValueError("Недопустимый статус: " + ", ".join(STATUSES))
    with WRITE_LOCK, db() as conn:
        cur = conn.execute("UPDATE requests SET status = ? WHERE id = ?", (status, req_id))
        if cur.rowcount == 0:
            return None
        row = conn.execute("SELECT * FROM requests WHERE id = ?", (req_id,)).fetchone()
    return dict(row)


class Handler(BaseHTTPRequestHandler):
    server_version = "KyrgyzTravelBackend/1.0"
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    # ---------- helpers ----------
    def _send(self, status: int, body: bytes, content_type: str, cache: str = "no-store") -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, x-admin-key")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, status: int, obj: object) -> None:
        self._send(status, json.dumps(obj, ensure_ascii=False).encode("utf-8"), "application/json; charset=utf-8")

    def _error(self, status: int, message: str) -> None:
        self._json(status, {"error": message})

    def _read_json(self):
        length = self.headers.get("Content-Length")
        if length is None:
            return {}
        try:
            size = int(length)
        except ValueError:
            raise ValueError("Некорректный Content-Length")
        if size < 0 or size > MAX_BODY:
            raise ValueError("Тело запроса слишком большое")
        raw = self.rfile.read(size)
        if not raw.strip():
            return {}
        try:
            return json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("Некорректный JSON")

    def _is_admin(self) -> bool:
        supplied = self.headers.get("x-admin-key", "")
        return bool(supplied) and hmac.compare_digest(supplied, ADMIN_KEY)

    def _require_admin(self) -> bool:
        if self._is_admin():
            return True
        self._error(HTTPStatus.UNAUTHORIZED, "Неверный ключ администратора")
        return False

    def _file(self, path: Path, cache: str = "no-cache") -> None:
        if not path.is_file():
            self._error(HTTPStatus.NOT_FOUND, "Файл не найден")
            return
        ctype = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
        if ctype.startswith("text/") or ctype in ("application/javascript", "application/json"):
            ctype += "; charset=utf-8"
        self._send(HTTPStatus.OK, path.read_bytes(), ctype, cache=cache)

    def _route_static(self, rel: str) -> None:
        root = (BASE_DIR / "static").resolve()
        target = (root / unquote(rel)).resolve()
        if not target.is_relative_to(root):
            self._error(HTTPStatus.FORBIDDEN, "Доступ запрещён")
            return
        self._file(target, cache="public, max-age=300")

    # ---------- verbs ----------
    def do_OPTIONS(self):
        self._send(HTTPStatus.NO_CONTENT, b"", "text/plain")

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        path = urlparse(self.path).path.rstrip("/") or "/"

        if path in ("/", "/index.html", "/templates/index.html"):
            self._file(BASE_DIR / "templates" / "index.html")
            return
        if path in ("/admin", "/admin.html", "/templates/admin.html"):
            self._file(BASE_DIR / "templates" / "admin.html")
            return
        if path.startswith("/static/"):
            self._route_static(path[len("/static/"):])
            return

        if path == "/api/health":
            self._json(HTTPStatus.OK, {"status": "ok", "db": DB_PATH.name, "time": now_iso()})
            return
        if path == "/api/tours":
            self._json(HTTPStatus.OK, get_tours())
            return
        if path == "/api/requests":
            if not self._require_admin():
                return
            self._json(HTTPStatus.OK, get_requests())
            return

        self._error(HTTPStatus.NOT_FOUND, "Маршрут не найден")

    def do_POST(self):
        path = urlparse(self.path).path.rstrip("/")
        if path == "/api/requests":
            try:
                payload = self._read_json()
                created = create_request(payload)
            except ValueError as exc:
                self._error(HTTPStatus.BAD_REQUEST, str(exc))
                return
            self._json(HTTPStatus.CREATED, {"ok": True, "id": created["id"], "status": created["status"]})
            return
        self._error(HTTPStatus.NOT_FOUND, "Маршрут не найден")

    def do_PUT(self):
        path = urlparse(self.path).path.rstrip("/")
        if path == "/api/tours":
            if not self._require_admin():
                return
            try:
                payload = self._read_json()
                count = save_tours(payload.get("tours") if isinstance(payload, dict) else payload)
            except ValueError as exc:
                self._error(HTTPStatus.BAD_REQUEST, str(exc))
                return
            self._json(HTTPStatus.OK, {"ok": True, "count": count})
            return
        self._error(HTTPStatus.NOT_FOUND, "Маршрут не найден")

    def do_PATCH(self):
        match = re.fullmatch(r"/api/requests/(\d+)", urlparse(self.path).path.rstrip("/"))
        if not match:
            self._error(HTTPStatus.NOT_FOUND, "Маршрут не найден")
            return
        if not self._require_admin():
            return
        try:
            payload = self._read_json()
            updated = update_status(int(match.group(1)), payload)
        except ValueError as exc:
            self._error(HTTPStatus.BAD_REQUEST, str(exc))
            return
        if updated is None:
            self._error(HTTPStatus.NOT_FOUND, "Заявка не найдена")
            return
        self._json(HTTPStatus.OK, updated)


def main() -> None:
    parser = argparse.ArgumentParser(description="Backend for Kyrgyzstan Travel")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    args = parser.parse_args()

    setup()
    httpd = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"Kyrgyzstan Travel backend: http://{args.host}:{args.port}")
    print(f"Админ-панель:             http://{args.host}:{args.port}/admin")
    print(f"Ключ администратора:      {ADMIN_KEY}  (файл: {KEY_FILE})")
    print(f"База данных SQLite:       {DB_PATH}")
    print("Остановка: Ctrl+C")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        httpd.server_close()


if __name__ == "__main__":
    main()
