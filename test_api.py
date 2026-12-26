#!/usr/bin/env python3
"""Integration tests for the Kyrgyzstan Travel backend (stdlib only)."""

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
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
        )
        cls.base = f"http://127.0.0.1:{cls.port}"
        for _ in range(60):
            try:
                cls.req("/api/health")
                break
            except Exception:
                if cls.proc.poll() is not None:
                    raise RuntimeError(cls.proc.stderr.read().decode())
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
            ("/static/js/app.js", b"/api/requests"),
            ("/static/js/admin.js", b"x-admin-key"),
            ("/static/css/style.css", b""),
            ("/static/img/hero.jpg", b"\xff\xd8"),
        ]:
            status, body = self.req(path)
            self.assertEqual(status, 200, path)
            self.assertIn(marker, body, path)

    def test_static_traversal_blocked(self):
        status, _ = self.req("/static/../server.py")
        self.assertIn(status, (403, 404))

    def test_default_tours(self):
        status, data = self.req("/api/tours")
        self.assertEqual(status, 200)
        self.assertEqual(len(data), 6)
        self.assertEqual(data[0], ["Ala-Kul Lake Trek", "Issyk-Kul", "Trekking", 4, 680, "Challenging"])

    def test_create_and_list_request(self):
        status, res = self.req("/api/requests", "POST", {
            "item": "Ala-Kul Lake Trek", "name": "Аня", "contact": "+7 900 000-00-00",
            "date": "2027-07-15", "guests": 2,
        })
        self.assertEqual(status, 201)
        self.assertEqual(res["status"], "new")
        rid = res["id"]

        # unauthorized read
        self.assertEqual(self.req("/api/requests")[0], 401)
        self.assertEqual(self.req("/api/requests", headers={"x-admin-key": "wrong"})[0], 401)

        status, items = self.req("/api/requests", headers={"x-admin-key": KEY})
        self.assertEqual(status, 200)
        row = next(r for r in items if r["id"] == rid)
        self.assertEqual(row["name"], "Аня")
        self.assertEqual(row["guests"], 2)
        self.assertEqual(row["date"], "2027-07-15")
        self.assertTrue(row["created"].endswith("Z"))

        # status update
        status, updated = self.req(f"/api/requests/{rid}", "PATCH", {"status": "confirmed"},
                                   {"x-admin-key": KEY})
        self.assertEqual(status, 200)
        self.assertEqual(updated["status"], "confirmed")
        self.assertEqual(self.req(f"/api/requests/{rid}", "PATCH", {"status": "confirmed"})[0], 401)
        self.assertEqual(self.req(f"/api/requests/{rid}", "PATCH", {"status": "bogus"},
                                  {"x-admin-key": KEY})[0], 400)
        self.assertEqual(self.req("/api/requests/99999", "PATCH", {"status": "new"},
                                  {"x-admin-key": KEY})[0], 404)

    def test_validation(self):
        self.assertEqual(self.req("/api/requests", "POST", {"name": "", "contact": ""})[0], 400)
        self.assertEqual(self.req("/api/requests", "POST", {"name": "Bob", "contact": "b@c.ru", "guests": 99})[0], 201)
        status, items = self.req("/api/requests", headers={"x-admin-key": KEY})
        self.assertEqual(next(r for r in items if r["name"] == "Bob")["guests"], 12)

    def test_tours_put_and_persistence(self):
        new_tours = [["Test Trek", "Naryn", "Trekking", 3, 450, "Easy"]]
        self.assertEqual(self.req("/api/tours", "PUT", new_tours)[0], 401)
        status, res = self.req("/api/tours", "PUT", new_tours, {"x-admin-key": KEY})
        self.assertEqual(status, 200)
        self.assertEqual(res["count"], 1)
        self.assertEqual(self.req("/api/tours")[1], new_tours)

        # invalid payload leaves data unchanged
        self.assertEqual(self.req("/api/tours", "PUT", [["bad"]], {"x-admin-key": KEY})[0], 400)
        self.assertEqual(self.req("/api/tours")[1], new_tours)
        self.assertTrue(self.db.is_file())


if __name__ == "__main__":
    unittest.main(verbosity=2)
