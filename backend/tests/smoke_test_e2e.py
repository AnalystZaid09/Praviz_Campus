#!/usr/bin/env python3
"""
Praviz Technologies Campus — End-to-End Smoke Test (Dummy Data)
Exercises auth, public/campus gating, course entitlements, Zoom/Meet access control,
3-user 15% referral discount & refund cap, granular RBAC, and all career tools.

Usage:
    # Start MongoDB + FastAPI first (with Razorpay keys blank for sandbox checkout):
    #   uvicorn app.main:app --port 8000
    python tests/smoke_test_e2e.py
    # Optional custom URL:
    #   PRAVIZ_API_URL=http://127.0.0.1:8000 python tests/smoke_test_e2e.py
"""

import os
import sys
import uuid

import httpx

BASE_URL = os.environ.get("PRAVIZ_API_URL", "http://127.0.0.1:8000").rstrip("/")
PASS_COUNT = 0
FAIL_COUNT = 0
SKIP_COUNT = 0


def check(name: str, condition: bool, detail: str = "") -> None:
    global PASS_COUNT, FAIL_COUNT
    if condition:
        PASS_COUNT += 1
        print(f"  [PASS] {name}")
    else:
        FAIL_COUNT += 1
        print(f"  [FAIL] {name}" + (f" -> {detail}" if detail else ""))


def skip(name: str, reason: str) -> None:
    global SKIP_COUNT
    SKIP_COUNT += 1
    print(f"  [SKIP] {name} -> {reason}")


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def register_dummy(client: httpx.Client, prefix: str, tag: str) -> tuple[str, dict]:
    email = f"{prefix}_{tag}@praviztest.com"
    resp = client.post(
        "/api/auth/register",
        json={
            "name": f"Test {prefix.title()}",
            "email": email,
            "password": "TestPass@2026",
            "college": "LNCT Bhopal",
        },
    )
    assert resp.status_code == 201, f"Register failed ({resp.status_code}): {resp.text}"
    data = resp.json()
    return data["access_token"], data["user"]


def login_user(client: httpx.Client, email: str, password: str) -> tuple[int, dict]:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    return resp.status_code, resp.json()


def main() -> int:
    tag = uuid.uuid4().hex[:6]
    print(f"\n=== Praviz Campus E2E Smoke Test (run tag: {tag}) ===")
    print(f"Target API: {BASE_URL}\n")

    with httpx.Client(base_url=BASE_URL, timeout=15.0) as client:
        # 1. Health & Public Catalog
        print("[1] Health & Public Website Security")
        try:
            health = client.get("/api/health")
        except httpx.RequestError as exc:
            print(f"  [FAIL] Cannot reach backend at {BASE_URL}: {exc}")
            print("         Start FastAPI first: uvicorn app.main:app --port 8000")
            return 1

        check("GET /api/health returns 200 ok", health.status_code == 200 and health.json().get("status") == "ok", health.text)

        catalog = client.get("/api/courses")
        courses = catalog.json().get("courses", []) if catalog.status_code == 200 else []
        check("GET /api/courses returns seeded catalog", len(courses) >= 5, f"count={len(courses)}")
        check("Catalog does NOT leak paid modules", all("modules" not in c for c in courses))

        check("Guest blocked from /api/resources (401)", client.get("/api/resources").status_code == 401)
        check("Guest blocked from /api/classes (401)", client.get("/api/classes").status_code == 401)
        check("Guest blocked from /api/courses/data-analytics-mastery/content (401)", client.get("/api/courses/data-analytics-mastery/content").status_code == 401)

        # 2. Student A (Free Campus + Locked Paid Content)
        print("\n[2] Student Registration & Free vs Paid Access Gating")
        stu_a_token, stu_a = register_dummy(client, "studentA", tag)
        hdr_a = auth_headers(stu_a_token)
        check("New student role is 'student'", stu_a.get("role") == "student")
        check("New student has_subscription is False", stu_a.get("has_subscription") is False)

        res_free = client.get("/api/resources", headers=hdr_a)
        check("Logged-in student gets free /api/resources (200)", res_free.status_code == 200)

        cls_before = client.get("/api/classes", headers=hdr_a).json().get("classes", [])
        free_cls = next((c for c in cls_before if c.get("course_id") == "free"), None)
        paid_cls = next((c for c in cls_before if c.get("course_id") == "data-analytics-mastery"), None)
        check("Free class exposes meeting_url to logged-in student", bool(free_cls and free_cls.get("meeting_url")))
        check("Paid Zoom class hides meeting_url & passcode from unentitled student", bool(paid_cls and paid_cls.get("meeting_url") is None and paid_cls.get("passcode") == ""))

        check(
            "Unentitled course player returns 403",
            client.get("/api/courses/data-analytics-mastery/content", headers=hdr_a).status_code == 403,
        )
        if paid_cls:
            check(
                "Unentitled paid class join returns 403",
                client.get(f"/api/classes/{paid_cls['id']}/join", headers=hdr_a).status_code == 403,
            )

        # 3. Payment Config, Subscription Unlock & 3-User 15% Referral Flow
        print("\n[3] Subscription Checkout & 3-User 15% Referral Cashback Flow")
        pay_cfg = client.get("/api/orders/payment-config").json()
        ref_code = None
        if pay_cfg.get("razorpay_enabled"):
            skip("Sandbox checkout & referral redemption tests", "RAZORPAY keys are enabled (sandbox /checkout is disabled by design).")
        else:
            buy_sub = client.post(
                "/api/orders/checkout",
                headers=hdr_a,
                json={"course_ids": ["pro-placement-pass"], "coupon_code": "PRAVIZ20", "payment_method": "upi"},
            )
            check("Student A buys pro-placement-pass with PRAVIZ20", buy_sub.status_code == 201, buy_sub.text)
            sub_paid = float(buy_sub.json()["order"]["total_amount"])
            expected_refund = round(sub_paid * 0.15, 2)

            check(
                "Pro Pass unlocks included course 'data-analytics-mastery' (200)",
                client.get("/api/courses/data-analytics-mastery/content", headers=hdr_a).status_code == 200,
            )
            check(
                "Individual unowned course 'python-genai-bootcamp' stays locked (403)",
                client.get("/api/courses/python-genai-bootcamp/content", headers=hdr_a).status_code == 403,
            )
            rebuy = client.post(
                "/api/orders/checkout",
                headers=hdr_a,
                json={"course_ids": ["sql-interview-pack"], "payment_method": "upi"},
            )
            check("Blocks re-buying already-included course 'sql-interview-pack' (400)", rebuy.status_code == 400, rebuy.text)

            if paid_cls:
                join_paid = client.get(f"/api/classes/{paid_cls['id']}/join", headers=hdr_a)
                check("Pro Pass unlocks Zoom class join link (200)", join_paid.status_code == 200 and "zoom.us" in join_paid.json().get("meeting_url", ""))

            ref_me = client.get("/api/referrals/me", headers=hdr_a).json()
            ref_code = ref_me.get("referral_code")
            check("Subscriber receives PVZ-REF-XXXXXX code", bool(ref_code and ref_code.startswith("PVZ-REF-")))

            self_val = client.post(
                "/api/coupons/validate",
                headers=hdr_a,
                json={"code": ref_code, "course_ids": ["python-genai-bootcamp"]},
            ).json()
            check("Blocks self-referral code validation", self_val.get("coupon_valid") is False)

            # 3 valid friend referrals
            f1_hdr = None
            for idx in (1, 2, 3):
                ftok, _ = register_dummy(client, f"friend{idx}", tag)
                fhdr = auth_headers(ftok)
                if idx == 1:
                    f1_hdr = fhdr
                val = client.post(
                    "/api/coupons/validate",
                    headers=fhdr,
                    json={"code": ref_code, "course_ids": ["python-genai-bootcamp"]},
                ).json()
                check(f"Friend {idx} gets 15% referral discount", val.get("coupon_valid") is True and abs(val.get("discount", 0) - round(1999 * 0.15, 2)) < 0.05, str(val))
                ord_r = client.post(
                    "/api/orders/checkout",
                    headers=fhdr,
                    json={"course_ids": ["python-genai-bootcamp"], "coupon_code": ref_code, "payment_method": "upi"},
                )
                check(f"Friend {idx} order completes (201)", ord_r.status_code == 201, ord_r.text)

            ref_after = client.get("/api/referrals/me", headers=hdr_a).json()
            check("Referrer slots used == 3/3", ref_after.get("used_slots") == 3 and ref_after.get("remaining_slots") == 0, str(ref_after))
            check(
                "Referrer pending refund == 3 × 15% of subscription paid",
                abs(ref_after.get("pending_refund_total", 0) - round(expected_refund * 3, 2)) < 0.1,
                f"got={ref_after.get('pending_refund_total')} expected={round(expected_refund * 3, 2)}",
            )

            # 4th friend must be rejected
            f4_tok, _ = register_dummy(client, "friend4", tag)
            val4 = client.post(
                "/api/coupons/validate",
                headers=auth_headers(f4_tok),
                json={"code": ref_code, "course_ids": ["python-genai-bootcamp"]},
            ).json()
            check("4th friend rejected at 3-user limit", val4.get("coupon_valid") is False, str(val4))

            # Friend 1 cannot redeem again
            val_dup = client.post(
                "/api/coupons/validate",
                headers=f1_hdr,
                json={"code": ref_code, "course_ids": ["excel-dashboards"]},
            ).json()
            check("Same friend blocked from reusing referral discount", val_dup.get("coupon_valid") is False)

        # 4. RBAC Enforcement Across Student / Mentor / Finance
        print("\n[4] Granular RBAC Access Control")
        check("Student blocked from POST /api/courses (403)", client.post("/api/courses", headers=hdr_a, json={"id": "hack-x", "title": "Hack", "price": 10, "mrp": 20}).status_code == 403)
        check("Student blocked from GET /api/users (403)", client.get("/api/users", headers=hdr_a).status_code == 403)

        m_code, m_data = login_user(client, "mentor@praviztechnologies.in", "Staff@2026")
        if m_code == 200:
            hdr_m = auth_headers(m_data["access_token"])
            check("Mentor can list admin online classes (200)", client.get("/api/classes/admin", headers=hdr_m).status_code == 200)
            check("Mentor blocked from POST /api/coupons (403)", client.post("/api/coupons", headers=hdr_m, json={"code": "NOPE10", "type": "percent", "value": 10}).status_code == 403)
            check("Mentor blocked from GET /api/users (403)", client.get("/api/users", headers=hdr_m).status_code == 403)
            cls_new = client.post(
                "/api/classes",
                headers=hdr_m,
                json={
                    "title": f"Smoke Test Meet {tag}",
                    "course_id": "free",
                    "platform": "google_meet",
                    "meeting_url": "https://meet.google.com/abc-defg-hij",
                    "mentor_name": "Syed Zaid Ali",
                    "scheduled_at": "2026-12-31T18:00",
                    "duration_minutes": 45,
                },
            )
            check("Mentor can schedule Google Meet class (201)", cls_new.status_code == 201, cls_new.text)
            if cls_new.status_code == 201:
                cid = cls_new.json()["live_class"]["id"]
                check("Mentor can flip class to 'live' (200)", client.put(f"/api/classes/{cid}", headers=hdr_m, json={"status": "live"}).status_code == 200)
                check("Mentor can delete test class (200)", client.delete(f"/api/classes/{cid}", headers=hdr_m).status_code == 200)
        else:
            skip("Mentor RBAC tests", f"Seeded mentor login returned {m_code}")

        f_code, f_data = login_user(client, "finance@praviztechnologies.in", "Staff@2026")
        if f_code == 200:
            hdr_f = auth_headers(f_data["access_token"])
            ref_adm = client.get("/api/referrals/admin", headers=hdr_f)
            check("Finance Manager can view /api/referrals/admin (200)", ref_adm.status_code == 200)
            check("Finance Manager blocked from POST /api/classes (403)", client.post("/api/classes", headers=hdr_f, json={"title": "Blocked", "course_id": "free", "platform": "google_meet", "meeting_url": "https://meet.google.com/abc-defg-hij", "scheduled_at": "2026-12-31T18:00"}).status_code == 403)
            if ref_code and ref_adm.status_code == 200:
                target_ref = next((r for r in ref_adm.json().get("referrals", []) if r.get("referral_code") == ref_code), None)
                if target_ref:
                    pay_r = client.patch(
                        f"/api/referrals/{target_ref['id']}/status",
                        headers=hdr_f,
                        json={"refund_status": "refunded", "payout_reference": f"UTR-TEST-{tag}"},
                    )
                    check("Finance Manager marks referral refund paid (200)", pay_r.status_code == 200, pay_r.text)
        else:
            skip("Finance RBAC tests", f"Seeded finance login returned {f_code}")

        # 5. Career Tools (Dummy Data)
        print("\n[5] Career Tools Endpoints (Dummy Data)")
        ats = client.post(
            "/api/resources/ats-check",
            headers=hdr_a,
            json={"track": "data-analyst", "resume_text": "Built SQL and Power BI KPI dashboards using Python Pandas. Increased reporting speed by 40%. GitHub portfolio included."},
        )
        check("ATS Checker returns score > 0", ats.status_code == 200 and ats.json().get("score", 0) > 0, ats.text)

        scam = client.post(
            "/api/resources/scam-scan",
            headers=hdr_a,
            json={"sender_email": "hr.fake@gmail.com", "message_text": "Direct selection without interview! Pay Rs 1,999 UPI registration fee within 2 hours on Telegram."},
        )
        check("Scam Shield flags fake paid offer (< 50 score)", scam.status_code == 200 and scam.json().get("score", 100) < 50, scam.text)

        sql_r = client.post(
            "/api/resources/sql-check",
            headers=hdr_a,
            json={"challenge_id": "sql-2", "query": "SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;"},
        )
        check("SQL Arena passes valid duplicate query", sql_r.status_code == 200 and sql_r.json().get("passed") is True, sql_r.text)

        star_r = client.post(
            "/api/career/star",
            headers=hdr_a,
            json={
                "prompt_title": "Challenging bug solved",
                "situation": "Our college placement portal experienced slow API responses during peak drive registrations with 600 concurrent students.",
                "task": "I owned backend profiling and needed to cut average endpoint latency below 200ms before the morning drive.",
                "action": "I analyzed slow queries, built missing MongoDB compound indexes, refactored N+1 lookups, and deployed Redis caching for catalog routes.",
                "result": "Reduced p95 latency by 72% from 680ms to 190ms and handled 650+ active students with zero timeouts.",
            },
        )
        check("STAR Lab scores & saves story (score >= 70)", star_r.status_code == 201 and star_r.json()["story"]["score"] >= 70, star_r.text)

        li_r = client.post(
            "/api/career/linkedin-audit",
            headers=hdr_a,
            json={
                "target_role": "fullstack",
                "headline": "Full-Stack Developer | React · FastAPI · MongoDB | Building Placement Apps",
                "about": "Final-year student who built 3 deployed web apps using React, FastAPI, MongoDB, SQL, Docker, and Tailwind CSS. Open to 2026 SDE roles — check my GitHub.",
                "skills": "React, FastAPI, MongoDB, SQL, Git",
            },
        )
        check("LinkedIn SEO returns score & suggested headline", li_r.status_code == 200 and li_r.json()["audit"]["score"] > 50, li_r.text)

        cmp_r = client.post(
            "/api/career/compare-offers",
            headers=hdr_a,
            json={
                "offer_a": {"company": "StartupX", "ctc_lpa": 8.0, "variable_pct": 10, "joining_bonus": 50000, "bond_months": 0, "city_tier": "metro", "learning_score": 9},
                "offer_b": {"company": "ServiceY", "ctc_lpa": 5.0, "variable_pct": 12, "joining_bonus": 0, "bond_months": 18, "city_tier": "tier2", "learning_score": 6},
            },
        )
        check("Dual Offer Comparator returns winner", cmp_r.status_code == 200 and cmp_r.json().get("winner") in ("a", "b", "tie"), cmp_r.text)

        job_r = client.post(
            "/api/career/jobs",
            headers=hdr_a,
            json={"company": "Acme Tech", "role": "SDE-1", "status": "applied", "ctc_lpa": 8.5, "location": "Remote"},
        )
        check("Kanban Job create (201)", job_r.status_code == 201, job_r.text)
        if job_r.status_code == 201:
            jid = job_r.json()["job"]["id"]
            check("Kanban Job move to interview (200)", client.patch(f"/api/career/jobs/{jid}", headers=hdr_a, json={"status": "interview"}).status_code == 200)
            check("Kanban Job delete (200)", client.delete(f"/api/career/jobs/{jid}", headers=hdr_a).status_code == 200)

        foc_r = client.post("/api/career/focus", headers=hdr_a, json={"minutes": 25, "label": "SQL Practice"})
        check("Pomodoro log updates 28-day heatmap & streak", foc_r.status_code == 201 and len(foc_r.json().get("heatmap", [])) == 28, foc_r.text)

    print(f"\n=== Summary: {PASS_COUNT} passed, {FAIL_COUNT} failed, {SKIP_COUNT} skipped ===")
    return 0 if FAIL_COUNT == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
