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
import base64
import binascii
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import sys
import threading
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

from content_defaults import DEFAULT_CONTENT, DEFAULT_TOURS

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DEFAULT_DB = DATA_DIR / "travel.db"
DEFAULT_KEY_FILE = DATA_DIR / "admin.key"
UPLOAD_DIR = BASE_DIR / "static" / "img" / "uploads"

STATUSES = ("new", "in progress", "confirmed", "cancelled")
CONTENT_SECTIONS = ("settings", "places", "regions", "tours", "itineraries", "services", "faq")
ALLOWED_IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
MAX_BODY = 8 * 1024 * 1024  # 8 MB (photo uploads)

mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/webp", ".webp")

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
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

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
                difficulty TEXT NOT NULL,
                description TEXT NOT NULL DEFAULT '',
                description_en TEXT NOT NULL DEFAULT '',
                images TEXT NOT NULL DEFAULT '[]'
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

            CREATE TABLE IF NOT EXISTS content (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
            """
        )
        # Migrate databases created by the earlier version of server.py
        existing_cols = {r["name"] for r in conn.execute("PRAGMA table_info(tours)")}
        for col, decl in (
            ("description", "TEXT NOT NULL DEFAULT ''"),
            ("description_en", "TEXT NOT NULL DEFAULT ''"),
            ("images", "TEXT NOT NULL DEFAULT '[]'"),
        ):
            if col not in existing_cols:
                conn.execute(f"ALTER TABLE tours ADD COLUMN {col} {decl}")

        # One-time upgrade of databases created by the earlier 6-column version:
        # fill stories/photos for untouched default tours.
        if conn.execute("SELECT 1 FROM content WHERE key = 'rich_tours_migrated'").fetchone() is None:
            for row in conn.execute("SELECT position, name, description, images FROM tours").fetchall():
                if row["description"] or row["images"] not in ("", "[]", None):
                    continue
                default = next(
                    (t for t in DEFAULT_TOURS if t[0] == row["name"]),
                    DEFAULT_TOURS[row["position"]] if 0 <= row["position"] < len(DEFAULT_TOURS) else None,
                )
                if default and len(default) > 6:
                    conn.execute(
                        "UPDATE tours SET description = ?, description_en = ?, images = ? WHERE position = ?",
                        (default[6], default[7], json.dumps(default[8], ensure_ascii=False), row["position"]),
                    )
            conn.execute("INSERT INTO content (key, value) VALUES ('rich_tours_migrated', '1')")

        if conn.execute("SELECT COUNT(*) FROM tours").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO tours (position, name, region, activity, days, price, difficulty, "
                "description, description_en, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                [
                    (i, *t[:6], t[6] if len(t) > 6 else "", t[7] if len(t) > 7 else "",
                     json.dumps(t[8], ensure_ascii=False) if len(t) > 8 else "[]")
                    for i, t in enumerate(DEFAULT_TOURS)
                ],
            )
        for key in ("settings", "places", "regions", "itineraries", "services", "faq"):
            if conn.execute("SELECT 1 FROM content WHERE key = ?", (key,)).fetchone() is None:
                conn.execute(
                    "INSERT INTO content (key, value) VALUES (?, ?)",
                    (key, json.dumps(DEFAULT_CONTENT[key], ensure_ascii=False)),
                )


# ---------- validation helpers ----------
def as_text(value, limit: int = 2000) -> str:
    if value is None:
        return ""
    return str(value).strip()[:limit]


def as_images(value) -> list[str]:
    if value is None:
        return []
    if isinstance(value, str):
        value = [s.strip() for s in value.split("\n") if s.strip()]
    if not isinstance(value, list):
        raise ValueError("Фото должны быть списком ссылок")
    result = []
    for url in value[:20]:
        u = as_text(url, 500)
        if not u:
            continue
        if not (u.startswith("/static/img/") or u.startswith("https://") or u.startswith("http://")):
            raise ValueError("Недопустимая ссылка на фото: " + u[:80])
        result.append(u)
    return result


def normalize_tour(row, index: int) -> tuple:
    if isinstance(row, (list, tuple)):
        if len(row) < 6:
            raise ValueError(f"Тур #{index + 1}: ожидается минимум 6 полей")
        name, region, activity, days, price, difficulty = row[:6]
        description = as_text(row[6] if len(row) > 6 else "", 3000)
        description_en = as_text(row[7] if len(row) > 7 else "", 3000)
        images = as_images(row[8] if len(row) > 8 else [])
    elif isinstance(row, dict):
        name = row.get("name")
        region = row.get("region")
        activity = row.get("activity", "")
        days = row.get("days")
        price = row.get("price")
        difficulty = row.get("difficulty", "")
        description = as_text(row.get("description"), 3000)
        description_en = as_text(row.get("description_en"), 3000)
        images = as_images(row.get("images"))
    else:
        raise ValueError(f"Тур #{index + 1}: некорректный формат")

    if not as_text(name, 200) or not as_text(region, 120):
        raise ValueError(f"Тур #{index + 1}: заполните название и регион")
    try:
        days_i = int(days)
        price_f = float(price)
    except (TypeError, ValueError):
        raise ValueError(f"Тур #{index + 1}: дни и цена должны быть числами")
    if days_i < 1 or days_i > 365:
        raise ValueError(f"Тур #{index + 1}: дни должны быть от 1 до 365")
    if price_f < 0 or price_f > 10_000_000:
        raise ValueError(f"Тур #{index + 1}: некорректная цена")

    return (
        as_text(name, 200), as_text(region, 120), as_text(activity, 120),
        days_i, price_f, as_text(difficulty, 80), description, description_en,
        json.dumps(images, ensure_ascii=False),
    )


def get_tours(full: bool = False) -> list:
    with db() as conn:
        rows = conn.execute("SELECT * FROM tours ORDER BY position").fetchall()
    result = []
    for r in rows:
        price = r["price"]
        price_out = int(price) if float(price).is_integer() else price
        images = json.loads(r["images"] or "[]")
        if full:
            result.append({
                "name": r["name"], "region": r["region"], "activity": r["activity"],
                "days": r["days"], "price": price_out, "difficulty": r["difficulty"],
                "description": r["description"], "description_en": r["description_en"],
                "images": images,
            })
        else:
            result.append([
                r["name"], r["region"], r["activity"], r["days"], price_out, r["difficulty"],
            ])
    return result


def save_tours(data: object) -> int:
    if isinstance(data, dict) and "tours" in data:
        data = data["tours"]
    if not isinstance(data, list):
        raise ValueError("Туры должны быть массивом")
    if len(data) > 500:
        raise ValueError("Слишком много туров (максимум 500)")
    cleaned = [normalize_tour(row, i) for i, row in enumerate(data)]
    with WRITE_LOCK, db() as conn:
        conn.execute("DELETE FROM tours")
        conn.executemany(
            "INSERT INTO tours (position, name, region, activity, days, price, difficulty, "
            "description, description_en, images) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            [(i, *row) for i, row in enumerate(cleaned)],
        )
    return len(cleaned)


def get_content_section(conn, key: str):
    row = conn.execute("SELECT value FROM content WHERE key = ?", (key,)).fetchone()
    return json.loads(row["value"]) if row else DEFAULT_CONTENT.get(key)


def get_site() -> dict:
    with db() as conn:
        content = {key: get_content_section(conn, key) for key in CONTENT_SECTIONS if key != "tours"}
    content["tours"] = get_tours(full=True)
    return content


def clean_place(item, i: int) -> dict:
    if not isinstance(item, dict):
        raise ValueError(f"Место #{i + 1}: некорректный формат")
    name = as_text(item.get("name"), 200)
    if not name:
        raise ValueError(f"Место #{i + 1}: пустое название")
    images = as_images(item.get("images"))
    image = as_text(item.get("image"), 500) or (images[0] if images else "")
    return {
        "name": name,
        "region": as_text(item.get("region"), 120),
        "category": as_text(item.get("category"), 80),
        "summary": as_text(item.get("summary"), 500),
        "description": as_text(item.get("description"), 3000),
        "description_en": as_text(item.get("description_en"), 3000),
        "image": image,
        "images": images or ([image] if image else []),
    }


def clean_region(item, i: int) -> dict:
    if not isinstance(item, dict):
        raise ValueError(f"Регион #{i + 1}: некорректный формат")
    name = as_text(item.get("name"), 120)
    if not name:
        raise ValueError(f"Регион #{i + 1}: пустое название")
    try:
        x = int(float(item.get("x", 500)))
        y = int(float(item.get("y", 400)))
    except (TypeError, ValueError):
        raise ValueError(f"Регион #{i + 1}: координаты должны быть числами")
    images = as_images(item.get("images"))
    image = as_text(item.get("image"), 500) or (images[0] if images else "")
    return {
        "name": name, "x": max(300, min(980, x)), "y": max(150, min(620, y)),
        "description": as_text(item.get("description"), 3000),
        "image": image,
        "images": images or ([image] if image else []),
    }


def clean_pairs(items, labels: tuple[str, str], section: str) -> list:
    if not isinstance(items, list):
        raise ValueError(f"Раздел «{section}» должен быть списком")
    out = []
    for item in items[:100]:
        if isinstance(item, dict):
            a = as_text(item.get(labels[0]), 500)
            b = item.get(labels[1])
        elif isinstance(item, (list, tuple)) and len(item) >= 2:
            a = as_text(item[0], 500)
            b = item[1]
        else:
            raise ValueError(f"Раздел «{section}»: некорректный элемент")
        if labels[0] == "title" and section == "itineraries":
            out.append([a, [as_text(d, 300) for d in (b or []) if as_text(d, 300)]])
        else:
            out.append([a, as_text(b, 2000)])
    return out


def save_content(payload: object) -> list[str]:
    if not isinstance(payload, dict):
        raise ValueError("Ожидается JSON-объект с разделами сайта")
    unknown = set(payload) - set(CONTENT_SECTIONS)
    if unknown:
        raise ValueError("Неизвестные разделы: " + ", ".join(sorted(unknown)))

    sections = []
    with WRITE_LOCK, db() as conn:
        for key, value in payload.items():
            if key == "tours":
                save_tours(value)
                sections.append(key)
                continue
            if key == "settings":
                if not isinstance(value, dict):
                    raise ValueError("settings должен быть объектом")
                cleaned = {k: as_text(v, 2000) for k, v in value.items() if k in DEFAULT_CONTENT["settings"]}
            elif key == "places":
                if not isinstance(value, list) or len(value) > 200:
                    raise ValueError("places должен быть списком (до 200)")
                cleaned = [clean_place(p, i) for i, p in enumerate(value)]
            elif key == "regions":
                if not isinstance(value, list) or len(value) > 50:
                    raise ValueError("regions должен быть списком (до 50)")
                cleaned = [clean_region(r, i) for i, r in enumerate(value)]
            elif key == "itineraries":
                cleaned = clean_pairs(value, ("title", "days"), "itineraries")
            elif key == "services":
                cleaned = clean_pairs(value, ("title", "description"), "services")
            elif key == "faq":
                cleaned = clean_pairs(value, ("question", "answer"), "faq")
            conn.execute(
                "INSERT INTO content (key, value) VALUES (?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (key, json.dumps(cleaned, ensure_ascii=False)),
            )
            sections.append(key)
    return sections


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


def list_uploads() -> list[str]:
    root = (BASE_DIR / "static" / "img").resolve()
    files = []
    for sub in ("places", "regions", "uploads"):
        folder = root / sub
        if folder.is_dir():
            for p in sorted(folder.iterdir()):
                if p.is_file() and p.suffix.lower() in ALLOWED_IMAGE_EXT:
                    files.append(f"/static/img/{sub}/{p.name}")
    return files


def save_upload(payload: object) -> str:
    if not isinstance(payload, dict):
        raise ValueError("Ожидается JSON-объект")
    data = as_text(payload.get("data"), 0) or payload.get("data")
    if not isinstance(data, str) or not data:
        raise ValueError("Нет данных изображения")
    if "," in data and data.startswith("data:"):
        data = data.split(",", 1)[1]
    try:
        raw = base64.b64decode(data, validate=True)
    except (binascii.Error, ValueError):
        raise ValueError("Некорректный base64")
    if not raw or len(raw) > 4 * 1024 * 1024:
        raise ValueError("Файл должен быть до 4 МБ")
    if raw[:3] == b"\xff\xd8\xff":
        ext = ".jpg"
    elif raw[:8] == b"\x89PNG\r\n\x1a\n":
        ext = ".png"
    elif raw[:4] == b"RIFF" and raw[8:12] == b"WEBP":
        ext = ".webp"
    elif raw[:6] in (b"GIF87a", b"GIF89a"):
        ext = ".gif"
    else:
        raise ValueError("Поддерживаются только JPG, PNG, WebP и GIF")

    name = uuid.uuid4().hex[:12] + ext
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    (UPLOAD_DIR / name).write_bytes(raw)
    return "/static/img/uploads/" + name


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
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"

        if path in ("/", "/index.html", "/templates/index.html"):
            self._file(BASE_DIR / "templates" / "index.html")
            return
        if path in ("/admin", "/admin.html", "/templates/admin.html"):
            self._file(BASE_DIR / "templates" / "admin.html")
            return
        if path.startswith("/static/"):
            self._route_static(path[len("/static/"):])
            return

        if path in ("/api/health", "/health"):
            self._json(HTTPStatus.OK, {"status": "ok", "db": DB_PATH.name, "time": now_iso()})
            return
        if path == "/api/site":
            self._json(HTTPStatus.OK, get_site())
            return
        if path == "/api/tours":
            full = "full" in parsed.query and "1" in parsed.query
            self._json(HTTPStatus.OK, get_tours(full=full))
            return
        if path == "/api/uploads":
            if not self._require_admin():
                return
            self._json(HTTPStatus.OK, list_uploads())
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
        if path == "/api/upload":
            if not self._require_admin():
                return
            try:
                url = save_upload(self._read_json())
            except ValueError as exc:
                self._error(HTTPStatus.BAD_REQUEST, str(exc))
                return
            self._json(HTTPStatus.CREATED, {"ok": True, "url": url})
            return
        self._error(HTTPStatus.NOT_FOUND, "Маршрут не найден")

    def do_PUT(self):
        path = urlparse(self.path).path.rstrip("/")
        if path in ("/api/tours", "/api/site"):
            if not self._require_admin():
                return
            try:
                payload = self._read_json()
                if path == "/api/tours":
                    count = save_tours(payload)
                    self._json(HTTPStatus.OK, {"ok": True, "count": count})
                else:
                    sections = save_content(payload)
                    self._json(HTTPStatus.OK, {"ok": True, "sections": sections})
            except ValueError as exc:
                self._error(HTTPStatus.BAD_REQUEST, str(exc))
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
