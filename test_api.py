#!/usr/bin/env python3
"""Integration tests for the Kyrgyzstan Travel backend (stdlib only)."""

import base64
import json
import os
import socket
import subprocess
import sys
import tempfile
import unittest
import urllib.error
import urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
KEY = "test-admin-key"
ADMIN = {"x-admin-key": KEY}
TINY_JPG = base64.b64encode(b"\xff\xd8\xff\xe0" + b"0" * 64).decode("ascii")


class BackendTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.db = Path(cls.tmp.name) / "test.db"
        cls.key_file = Path(cls.tmp.name) / "admin.key"
        with socket.socket() as s:
            s.bind(("127.0.0.1", 0))
            cls.port = s.getsockname()[1]
        env = os.environ.copy()
        env.update({
            "TRAVEL_DB": str(cls.db),
            "ADMIN_KEY_FILE": str(cls.key_file),
            "ADMIN_KEY": KEY,
        })
        cls.proc = subprocess.Popen(
            [sys.executable, str(BASE / "server.py"), "--host", "127.0.0.1", "--port", str(cls.port)],
            env=env,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        cls.base = f"http://127.0.0.1:{cls.port}"
        for _ in range(60):
            try:
                cls.req("/api/health")
                break
            except Exception:
                if cls.proc.poll() is not None:
                    raise RuntimeError(f"Server exited with code {cls.proc.returncode}")
                import time
                time.sleep(0.05)
        else:
            raise RuntimeError("Server did not start")

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate()
        try:
            cls.proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            cls.proc.kill()
        cls.tmp.cleanup()
        for rel in getattr(cls, "uploads", []):
            path = BASE / rel.lstrip("/")
            if path.is_file():
                path.unlink()

    @classmethod
    def req(cls, path, method="GET", data=None, headers=None):
        body = json.dumps(data).encode("utf-8") if data is not None else None
        hdrs = dict(headers or {})
        if body is not None and "Content-Type" not in hdrs:
            hdrs["Content-Type"] = "application/json"
        r = urllib.request.Request(cls.base + path, data=body, headers=hdrs, method=method)
        try:
            with urllib.request.urlopen(r, timeout=5) as resp:
                raw = resp.read()
                ctype = resp.headers.get("Content-Type", "")
                return resp.status, json.loads(raw) if "application/json" in ctype else raw
        except urllib.error.HTTPError as e:
            raw = e.read()
            ctype = e.headers.get("Content-Type", "")
            return e.code, json.loads(raw) if "application/json" in ctype else raw

    def test_pages_and_static(self):
        for path, marker in [
            ("/", b"Kyrgyzstan Travel"),
            ("/admin", b"\xd0\x90\xd0\xb4\xd0\xbc\xd0\xb8\xd0\xbd"),
            ("/static/js/app.js", b"/api/site"),
            ("/static/js/admin.js", b"x-admin-key"),
            ("/static/css/style.css", b"--ease"),
            ("/static/css/admin.css", b"softRise"),
            ("/static/img/places/son-kul-1.jpg", b"\xff\xd8"),
            ("/static/img/regions/naryn.jpg", b"\xff\xd8"),
        ]:
            status, body = self.req(path)
            self.assertEqual(status, 200, path)
            self.assertIn(marker, body, path)

    def test_static_traversal_blocked(self):
        status, _ = self.req("/static/../server.py")
        self.assertIn(status, (403, 404))

    def test_default_tours_legacy_contract(self):
        status, data = self.req("/api/tours")
        self.assertEqual(status, 200)
        self.assertEqual(len(data), 6)
        self.assertEqual(data[0], ["Ala-Kul Lake Trek", "Issyk-Kul", "Trekking", 4, 680, "Challenging"])
        status, rich = self.req("/api/tours?full=1")
        self.assertEqual(status, 200)
        self.assertTrue(rich[0]["description"])
        self.assertTrue(rich[0]["images"])

    def test_site_content_defaults(self):
        status, data = self.req("/api/site")
        self.assertEqual(status, 200)
        self.assertIn("settings", data)
        self.assertEqual(len(data["places"]), 12)
        self.assertEqual(len(data["regions"]), 7)
        self.assertEqual(len(data["tours"]), 6)
        for place in data["places"]:
            self.assertTrue(place["description"], place["name"])
            self.assertTrue(place["images"], place["name"])
            for url in place["images"]:
                self.assertEqual(self.req(url)[0], 200, url)
        for region in data["regions"]:
            self.assertTrue(region["description"], region["name"])
            self.assertTrue(region["images"], region["name"])

    def test_create_and_list_request(self):
        status, res = self.req("/api/requests", "POST", {
            "item": "Ala-Kul Lake Trek", "name": "Аня", "contact": "+7 900 000-00-00",
            "date": "2027-07-15", "guests": 2,
        })
        self.assertEqual(status, 201)
        self.assertEqual(res["status"], "new")
        rid = res["id"]

        self.assertEqual(self.req("/api/requests")[0], 401)
        self.assertEqual(self.req("/api/requests", headers={"x-admin-key": "wrong"})[0], 401)

        status, items = self.req("/api/requests", headers=ADMIN)
        self.assertEqual(status, 200)
        row = next(r for r in items if r["id"] == rid)
        self.assertEqual(row["name"], "Аня")
        self.assertEqual(row["guests"], 2)
        self.assertEqual(row["date"], "2027-07-15")
        self.assertTrue(row["created"].endswith("Z"))

        status, updated = self.req(f"/api/requests/{rid}", "PATCH", {"status": "confirmed"}, ADMIN)
        self.assertEqual(status, 200)
        self.assertEqual(updated["status"], "confirmed")
        self.assertEqual(self.req(f"/api/requests/{rid}", "PATCH", {"status": "confirmed"})[0], 401)
        self.assertEqual(self.req(f"/api/requests/{rid}", "PATCH", {"status": "bogus"}, ADMIN)[0], 400)
        self.assertEqual(self.req("/api/requests/99999", "PATCH", {"status": "new"}, ADMIN)[0], 404)

    def test_validation(self):
        self.assertEqual(self.req("/api/requests", "POST", {"name": "", "contact": ""})[0], 400)
        self.assertEqual(self.req("/api/requests", "POST", {"name": "Bob", "contact": "b@c.ru", "guests": 99})[0], 201)
        status, items = self.req("/api/requests", headers=ADMIN)
        self.assertEqual(next(r for r in items if r["name"] == "Bob")["guests"], 12)

    def test_tours_put_and_persistence(self):
        new_tours = [{
            "name": "Test Trek", "region": "Naryn", "activity": "Trekking",
            "days": 3, "price": 450, "difficulty": "Easy",
            "description": "Короткий тестовый маршрут", "description_en": "Short test route",
            "images": ["/static/img/places/son-kul-1.jpg"],
        }]
        self.assertEqual(self.req("/api/tours", "PUT", new_tours)[0], 401)
        status, res = self.req("/api/tours", "PUT", new_tours, ADMIN)
        self.assertEqual(status, 200)
        self.assertEqual(res["count"], 1)
        self.assertEqual(self.req("/api/tours")[1], [["Test Trek", "Naryn", "Trekking", 3, 450, "Easy"]])
        self.assertEqual(self.req("/api/site")[1]["tours"], new_tours)

        self.assertEqual(self.req("/api/tours", "PUT", [["bad"]], ADMIN)[0], 400)
        self.assertEqual(self.req("/api/tours")[1], [["Test Trek", "Naryn", "Trekking", 3, 450, "Easy"]])
        self.assertTrue(self.db.is_file())

    def test_site_put_and_upload(self):
        self.assertEqual(self.req("/api/site", "PUT", {"settings": {"hero_title": "X"}})[0], 401)
        status, res = self.req("/api/site", "PUT", {"settings": {"hero_title": "Новый заголовок"}}, ADMIN)
        self.assertEqual(status, 200)
        self.assertEqual(res["sections"], ["settings"])
        self.assertEqual(self.req("/api/site")[1]["settings"]["hero_title"], "Новый заголовок")

        self.assertEqual(self.req("/api/upload", "POST", {"data": TINY_JPG})[0], 401)
        status, up = self.req("/api/upload", "POST", {"data": TINY_JPG}, ADMIN)
        self.assertEqual(status, 201)
        self.assertTrue(up["url"].startswith("/static/img/uploads/"))
        self.__class__.uploads = getattr(self.__class__, "uploads", []) + [up["url"]]
        self.assertEqual(self.req(up["url"])[0], 200)
        status, files = self.req("/api/uploads", headers=ADMIN)
        self.assertEqual(status, 200)
        self.assertIn(up["url"], files)

        # bad image rejected
        self.assertEqual(self.req("/api/upload", "POST", {"data": base64.b64encode(b"hello").decode()}, ADMIN)[0], 400)
        # unknown section rejected
        self.assertEqual(self.req("/api/site", "PUT", {"unknown": []}, ADMIN)[0], 400)


if __name__ == "__main__":
    unittest.main(verbosity=2)
