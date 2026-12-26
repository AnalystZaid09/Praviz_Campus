#!/usr/bin/env python3
"""
Praviz Technologies Campus — Full-Stack REST API + SQLite3 Database Server
Founders: Pranjal Joshi & Syed Zaid Ali
Zero external dependencies (Python 3 stdlib: http.server + sqlite3 + json).

Usage:
    python3 praviz_campus_server.py
    # Opens on http://127.0.0.1:8787
    # Serves praviz_technologies.html at / and persists all Admin CMS, Courses,
    # Coupons, Events, Orders, and Student Progress inside praviz_campus.db.
"""

import json
import math
import os
import sqlite3
import sys
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse, parse_qs

HOST = os.environ.get("PRAVIZ_HOST", "127.0.0.1")
PORT = int(os.environ.get("PRAVIZ_PORT", "8787"))
BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "praviz_campus.db"
HTML_PATH = BASE_DIR / "praviz_technologies.html"


MAX_BODY_BYTES = 2 * 1024 * 1024  # 2 MB payload safety cap


def safe_int(val, default: int = 0, min_v: int = 0, max_v: int = 10_000_000) -> int:
    try:
        if isinstance(val, bool) or val is None or val == "":
            return default
        num = int(float(val))
    except (ValueError, TypeError, OverflowError):
        return default
    return max(min_v, min(max_v, num))


def safe_float(val, default: float = 0.0, min_v: float = 0.0, max_v: float = 100_000_000.0) -> float:
    try:
        if isinstance(val, bool) or val is None or val == "":
            return default
        num = float(val)
        if not math.isfinite(num):
            return default
    except (ValueError, TypeError, OverflowError):
        return default
    return max(min_v, min(max_v, num))


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA synchronous=NORMAL")
    conn.execute("PRAGMA busy_timeout=15000")
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS cms_config (
                key TEXT PRIMARY KEY,
                value_json TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS courses (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                badge TEXT DEFAULT '',
                price REAL NOT NULL,
                mrp REAL NOT NULL,
                duration TEXT DEFAULT 'Self-Paced',
                description TEXT DEFAULT '',
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS coupons (
                code TEXT PRIMARY KEY,
                discount_type TEXT NOT NULL,
                discount_value REAL NOT NULL,
                min_order REAL DEFAULT 0,
                label TEXT DEFAULT '',
                active INTEGER DEFAULT 1,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS orders (
                order_id TEXT PRIMARY KEY,
                student_name TEXT DEFAULT 'Student',
                items_json TEXT NOT NULL,
                total_amount REAL NOT NULL,
                coupon_code TEXT DEFAULT '',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS certificates (
                cert_id TEXT PRIMARY KEY,
                student_name TEXT NOT NULL,
                college TEXT DEFAULT '',
                track TEXT NOT NULL,
                xp INTEGER DEFAULT 0,
                issued_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS student_profiles (
                handle TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                college TEXT DEFAULT '',
                role TEXT DEFAULT '',
                xp INTEGER DEFAULT 0,
                streak INTEGER DEFAULT 1,
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS lesson_progress (
                lesson_key TEXT PRIMARY KEY,
                completed INTEGER DEFAULT 0,
                note TEXT DEFAULT '',
                updated_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS audit_log (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                action TEXT NOT NULL,
                detail TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS campus_doubts (
                id TEXT PRIMARY KEY,
                author TEXT NOT NULL,
                college TEXT DEFAULT '',
                track TEXT NOT NULL,
                title TEXT NOT NULL,
                body TEXT NOT NULL,
                upvotes INTEGER DEFAULT 1,
                bounty_xp INTEGER DEFAULT 25,
                mentor_reply TEXT DEFAULT '',
                mentor_name TEXT DEFAULT '',
                solved INTEGER DEFAULT 0,
                pinned INTEGER DEFAULT 0,
                created_at TEXT NOT NULL
            );
            """
        )


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def ensure_doubts_seeded(conn: sqlite3.Connection) -> None:
    cnt = conn.execute("SELECT COUNT(*) FROM campus_doubts").fetchone()[0]
    if cnt > 0:
        return
    seeds = [
        (
            "dbt-101", "Rohan Verma", "LNCT Bhopal", "Placement",
            "Off-campus SDE-1 cold emails: attach resume PDF or Notion portfolio link?",
            "Applying to 2026 startup roles from a Tier-3 college. Recruiters rarely open raw Drive links—what actually gets replies?",
            34, 25,
            "Lead with a 2-line proof-of-work metric + 1 live deployed URL + GitHub repo, and attach a crisp 1-page ATS PDF (<150 KB). Never send Google Drive links with request-access friction.",
            "Pranjal Joshi", 1, 1, now_iso()
        ),
        (
            "dbt-102", "Ananya Tiwari", "RGPV Bhopal", "DSA",
            "Best 2-week DSA pattern order before campus OA tests?",
            "Only 14 days left before mass + product OAs. Should I grind DP first or lock down Sliding Window, Graphs & Binary Search?",
            27, 25,
            "80% of campus OAs hit Arrays/Two-Pointers, Sliding Window, Binary Search on Answer, Trees/BFS, and 1D DP. Master 45 high-frequency patterns before touching hard 2D DP.",
            "Syed Zaid Ali", 1, 1, now_iso()
        ),
        (
            "dbt-103", "Kabir Meena", "TIT Bhopal", "Web Dev",
            "How to make a full-stack project stand out to hiring managers?",
            "Everyone has an e-commerce clone or Netflix clone. What architecture feature makes interviewers pause and ask deep questions?",
            19, 25, "", "", 0, 0, now_iso()
        ),
        (
            "dbt-104", "Sneha Patel", "SGSITS Indore", "College Exams",
            "Balancing 7th-sem minor project viva with off-campus interview prep?",
            "Viva dates clashed with two technical rounds this week. Any quick framework to convert my portfolio app into the college project report?",
            15, 25, "", "", 0, 0, now_iso()
        ),
    ]
    conn.executemany(
        "INSERT OR IGNORE INTO campus_doubts (id, author, college, track, title, body, upvotes, bounty_xp, mentor_reply, mentor_name, solved, pinned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
        seeds,
    )


def table_counts() -> dict:
    with get_conn() as conn:
        counts = {}
        for tbl in ("cms_config", "courses", "coupons", "orders", "audit_log"):
            counts[tbl] = conn.execute(f"SELECT COUNT(*) FROM {tbl}").fetchone()[0]
        return counts


def sync_full_state(payload: dict) -> dict:
    ts = now_iso()
    cms = payload.get("cms") or {}
    products = payload.get("products") or []
    coupons = payload.get("coupons") or {}
    student_state = payload.get("studentState") or {}

    with get_conn() as conn:
        conn.execute(
            "INSERT OR REPLACE INTO cms_config (key, value_json, updated_at) VALUES (?, ?, ?)",
            ("cms_master", json.dumps(cms, ensure_ascii=False), ts),
        )
        conn.execute(
            "INSERT OR REPLACE INTO cms_config (key, value_json, updated_at) VALUES (?, ?, ?)",
            ("student_state", json.dumps(student_state, ensure_ascii=False), ts),
        )

        for p in products:
            pid = str(p.get("id") or "")
            if not pid:
                continue
            conn.execute(
                """
                INSERT OR REPLACE INTO courses
                (id, title, category, badge, price, mrp, duration, description, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    pid,
                    str(p.get("title", "")),
                    str(p.get("category", "course")),
                    str(p.get("badge", "")),
                    safe_float(p.get("price", 0)),
                    safe_float(p.get("mrp", 0)),
                    str(p.get("duration", "Self-Paced")),
                    str(p.get("desc", "")),
                    ts,
                ),
            )

        for code, cdata in coupons.items():
            conn.execute(
                """
                INSERT OR REPLACE INTO coupons
                (code, discount_type, discount_value, min_order, label, active, updated_at)
                VALUES (?, ?, ?, ?, ?, 1, ?)
                """,
                (
                    str(code).upper(),
                    str(cdata.get("type", "percent")),
                    safe_float(cdata.get("value", 0)),
                    safe_float(cdata.get("minOrder", 0)),
                    str(cdata.get("label", "")),
                    ts,
                ),
            )

        for order in student_state.get("orders") or []:
            oid = str(order.get("id") or f"ORD-{ts}")
            conn.execute(
                """
                INSERT OR REPLACE INTO orders
                (order_id, student_name, items_json, total_amount, coupon_code, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    oid,
                    str(order.get("studentName", "Praviz Student")),
                    json.dumps(order.get("items", []), ensure_ascii=False),
                    safe_float(order.get("total", 0)),
                    str(order.get("coupon", "")),
                    str(order.get("date", ts)),
                ),
            )

        conn.execute(
            "INSERT INTO audit_log (action, detail, created_at) VALUES (?, ?, ?)",
            (
                "FULL_SYNC",
                f"Synced {len(products)} courses, {len(coupons)} coupons, {len(student_state.get('orders') or [])} orders",
                ts,
            ),
        )

    return {"status": "synced", "updated_at": ts, "tables": table_counts()}


def load_full_state() -> dict:
    with get_conn() as conn:
        row_cms = conn.execute(
            "SELECT value_json FROM cms_config WHERE key = 'cms_master'"
        ).fetchone()
        row_st = conn.execute(
            "SELECT value_json FROM cms_config WHERE key = 'student_state'"
        ).fetchone()
        courses = [dict(r) for r in conn.execute("SELECT * FROM courses ORDER BY updated_at DESC").fetchall()]
        coupons = [dict(r) for r in conn.execute("SELECT * FROM coupons WHERE active = 1").fetchall()]
        orders = [dict(r) for r in conn.execute("SELECT * FROM orders ORDER BY created_at DESC LIMIT 50").fetchall()]
    return {
        "status": "ok",
        "cms": json.loads(row_cms["value_json"]) if row_cms else {},
        "studentState": json.loads(row_st["value_json"]) if row_st else {},
        "courses": courses,
        "coupons": coupons,
        "orders": orders,
        "tables": table_counts(),
    }


class PravizHandler(BaseHTTPRequestHandler):
    def _send_cors(self) -> None:
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")

    def _send_json(self, data: dict, status: int = 200) -> None:
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self._send_cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_cors()
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path in ("/", "/index.html", "/praviz_technologies.html"):
            if HTML_PATH.exists():
                body = HTML_PATH.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
            else:
                self._send_json({"error": "praviz_technologies.html not found next to server"}, 404)
            return

        if path == "/api/health":
            self._send_json(
                {
                    "status": "ok",
                    "service": "Praviz Technologies Campus API",
                    "db": str(DB_PATH.name),
                    "tables": table_counts(),
                    "timestamp": now_iso(),
                }
            )
            return

        if path == "/api/progress":
            with get_conn() as conn:
                rows = [dict(r) for r in conn.execute("SELECT lesson_key, completed, note, updated_at FROM lesson_progress").fetchall()]
            self._send_json({"ok": True, "progress": rows})
            return

        if path == "/api/leaderboard":
            with get_conn() as conn:
                rows = [dict(r) for r in conn.execute("SELECT handle, name, college, role, xp, streak, updated_at FROM student_profiles ORDER BY xp DESC LIMIT 20").fetchall()]
            self._send_json({"ok": True, "leaderboard": rows})
            return

        if path == "/api/certificates":
            cid = parse_qs(urlparse(self.path).query).get("id", [""])[0].strip()
            with get_conn() as conn:
                if cid:
                    row = conn.execute("SELECT * FROM certificates WHERE cert_id = ?", (cid,)).fetchone()
                    self._send_json({"ok": bool(row), "certificate": dict(row) if row else None})
                else:
                    rows = [dict(r) for r in conn.execute("SELECT * FROM certificates ORDER BY issued_at DESC LIMIT 20").fetchall()]
                    self._send_json({"ok": True, "certificates": rows})
            return

        if path == "/api/state":
            self._send_json(load_full_state())
            return

        if path == "/api/courses":
            with get_conn() as conn:
                rows = [dict(r) for r in conn.execute("SELECT * FROM courses").fetchall()]
            self._send_json({"status": "ok", "courses": rows})
            return

        if path == "/api/orders":
            with get_conn() as conn:
                rows = [dict(r) for r in conn.execute("SELECT * FROM orders ORDER BY created_at DESC").fetchall()]
            self._send_json({"status": "ok", "orders": rows})
            return

        if path == "/api/analytics/summary":
            with get_conn() as conn:
                orders_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
                revenue_inr = conn.execute("SELECT COALESCE(SUM(total_amount), 0) FROM orders").fetchone()[0]
                courses_count = conn.execute("SELECT COUNT(*) FROM courses").fetchone()[0]
                active_coupons = conn.execute("SELECT COUNT(*) FROM coupons").fetchone()[0]
                certificates_issued = conn.execute("SELECT COUNT(*) FROM certificates").fetchone()[0]
                students_count = conn.execute("SELECT COUNT(*) FROM student_profiles").fetchone()[0]
                total_xp = conn.execute("SELECT COALESCE(SUM(xp), 0) FROM student_profiles").fetchone()[0]
                lessons_completed = conn.execute("SELECT COUNT(*) FROM lesson_progress WHERE completed = 1").fetchone()[0]
                audit_events = conn.execute("SELECT COUNT(*) FROM audit_log").fetchone()[0]
                ensure_doubts_seeded(conn)
                doubts_count = conn.execute("SELECT COUNT(*) FROM campus_doubts").fetchone()[0]
                top_row = conn.execute("SELECT name, xp FROM student_profiles ORDER BY xp DESC LIMIT 1").fetchone()
            self._send_json({
                "status": "ok",
                "summary": {
                    "orders_count": orders_count,
                    "revenue_inr": revenue_inr,
                    "courses_count": courses_count,
                    "active_coupons": active_coupons,
                    "certificates_issued": certificates_issued,
                    "students_count": students_count,
                    "total_xp": total_xp,
                    "lessons_completed": lessons_completed,
                    "audit_events": audit_events,
                    "doubts_count": doubts_count,
                    "top_student": dict(top_row) if top_row else None,
                    "server_time": datetime.now(timezone.utc).isoformat()
                }
            })
            return

        if path == "/api/doubts":
            with get_conn() as conn:
                ensure_doubts_seeded(conn)
                rows = [
                    dict(r)
                    for r in conn.execute(
                        "SELECT * FROM campus_doubts ORDER BY pinned DESC, upvotes DESC, created_at DESC"
                    ).fetchall()
                ]
            self._send_json({"status": "ok", "doubts": rows})
            return

        self._send_json({"error": f"Unknown route: {path}"}, 404)

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        raw_len = self.headers.get("Content-Length", "0").strip()
        try:
            length = int(raw_len)
        except ValueError:
            self._send_json({"ok": False, "error": "Invalid Content-Length header"}, 400)
            return
        if length < 0:
            self._send_json({"ok": False, "error": "Negative Content-Length not allowed"}, 400)
            return
        if length > MAX_BODY_BYTES:
            self._send_json({"ok": False, "error": "Payload too large (max 2MB)"}, 413)
            return
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json({"ok": False, "error": "Invalid JSON body"}, 400)
            return
        if not isinstance(payload, dict):
            self._send_json({"ok": False, "error": "JSON body must be an object"}, 400)
            return

        if path == "/api/progress":
            key = str(payload.get("lesson_key", "")).strip()
            if not key:
                self._send_json({"ok": False, "error": "lesson_key required"}, 400)
                return
            completed = 1 if payload.get("completed") else 0
            note = str(payload.get("note", ""))
            with get_conn() as conn:
                conn.execute(
                    "INSERT INTO lesson_progress (lesson_key, completed, note, updated_at) VALUES (?, ?, ?, ?) "
                    "ON CONFLICT(lesson_key) DO UPDATE SET completed=excluded.completed, note=excluded.note, updated_at=excluded.updated_at",
                    (key, completed, note, now_iso()),
                )
            self._send_json({"ok": True, "lesson_key": key, "completed": bool(completed)})
            return

        if path == "/api/leaderboard":
            handle = str(payload.get("handle", "")).strip()
            name = str(payload.get("name", "Student")).strip()
            if not handle:
                self._send_json({"ok": False, "error": "handle required"}, 400)
                return
            with get_conn() as conn:
                conn.execute(
                    "INSERT INTO student_profiles (handle, name, college, role, xp, streak, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?) "
                    "ON CONFLICT(handle) DO UPDATE SET name=excluded.name, college=excluded.college, role=excluded.role, xp=excluded.xp, streak=excluded.streak, updated_at=excluded.updated_at",
                    (handle, name, str(payload.get("college", "")), str(payload.get("role", "")), safe_int(payload.get("xp", 0), 0, 0, 1_000_000), safe_int(payload.get("streak", 1), 1, 0, 3650), now_iso()),
                )
            self._send_json({"ok": True, "handle": handle})
            return

        if path == "/api/certificates":
            cid = str(payload.get("cert_id", "")).strip()
            name = str(payload.get("student_name", "")).strip()
            track = str(payload.get("track", "")).strip()
            if not cid or not name or not track:
                self._send_json({"ok": False, "error": "cert_id, student_name, and track required"}, 400)
                return
            with get_conn() as conn:
                conn.execute(
                    "INSERT INTO certificates (cert_id, student_name, college, track, xp, issued_at) VALUES (?, ?, ?, ?, ?, ?) "
                    "ON CONFLICT(cert_id) DO UPDATE SET student_name=excluded.student_name, college=excluded.college, track=excluded.track, xp=excluded.xp, issued_at=excluded.issued_at",
                    (cid, name, str(payload.get("college", "")), track, safe_int(payload.get("xp", 0), 0, 0, 1_000_000), now_iso()),
                )
            self._send_json({"ok": True, "cert_id": cid})
            return

        if path == "/api/sync":
            result = sync_full_state(payload)
            self._send_json(result)
            return

        if path == "/api/doubts":
            action = str(payload.get("action", "create")).strip()
            with get_conn() as conn:
                ensure_doubts_seeded(conn)
                if action == "create":
                    did = str(payload.get("id") or f"dbt-{int(datetime.now(timezone.utc).timestamp()*1000)}").strip()
                    title = str(payload.get("title", "")).strip()
                    body = str(payload.get("body", "")).strip()
                    if not title or not body:
                        self._send_json({"ok": False, "error": "title and body required"}, 400)
                        return
                    conn.execute(
                        "INSERT OR REPLACE INTO campus_doubts (id, author, college, track, title, body, upvotes, bounty_xp, mentor_reply, mentor_name, solved, pinned, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                        (
                            did,
                            str(payload.get("author", "Campus Student")).strip() or "Campus Student",
                            str(payload.get("college", "Praviz Campus")).strip(),
                            str(payload.get("track", "Placement")).strip() or "Placement",
                            title, body, 1, safe_int(payload.get("bounty_xp", 25), 25, 0, 500),
                            "", "", 0, 0, now_iso()
                        ),
                    )
                    self._send_json({"ok": True, "id": did})
                    return
                did = str(payload.get("id", "")).strip()
                if not did:
                    self._send_json({"ok": False, "error": "id required"}, 400)
                    return
                if action == "upvote":
                    conn.execute("UPDATE campus_doubts SET upvotes = upvotes + 1 WHERE id = ?", (did,))
                    self._send_json({"ok": True, "id": did})
                    return
                if action == "mentor_reply":
                    reply_txt = str(payload.get("mentor_reply", "")).strip()[:4000]
                    if not reply_txt:
                        self._send_json({"ok": False, "error": "mentor_reply required"}, 400)
                        return
                    mentor_nm = (str(payload.get("mentor_name", "Pranjal Joshi")).strip() or "Pranjal Joshi")[:120]
                    conn.execute(
                        "UPDATE campus_doubts SET mentor_reply = ?, mentor_name = ?, solved = 1 WHERE id = ?",
                        (reply_txt, mentor_nm, did),
                    )
                    self._send_json({"ok": True, "id": did})
                    return
                if action == "toggle_pin":
                    conn.execute("UPDATE campus_doubts SET pinned = CASE WHEN pinned = 1 THEN 0 ELSE 1 END WHERE id = ?", (did,))
                    self._send_json({"ok": True, "id": did})
                    return
                if action == "delete":
                    conn.execute("DELETE FROM campus_doubts WHERE id = ?", (did,))
                    self._send_json({"ok": True, "id": did})
                    return
                self._send_json({"ok": False, "error": f"Unknown doubt action: {action}"}, 400)
                return

        self._send_json({"error": f"Unknown POST route: {path}"}, 404)

    def log_message(self, fmt: str, *args) -> None:
        sys.stderr.write(f"[PravizAPI] {self.address_string()} - {fmt % args}\n")


def main() -> None:
    init_db()
    server = ThreadingHTTPServer((HOST, PORT), PravizHandler)
    print(f"Praviz Technologies Campus Full-Stack Server running at http://{HOST}:{PORT}")
    print(f"SQLite Database: {DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down Praviz Campus Server.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
