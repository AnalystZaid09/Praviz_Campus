import re
import uuid
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import get_current_user, get_optional_user, now_iso
from app.models.schemas import (
    FocusSessionCreate,
    JobApplicationCreate,
    JobApplicationUpdate,
    LinkedInAuditRequest,
    OfferCompareRequest,
    OfferProfile,
    StarStoryCreate,
)

router = APIRouter(prefix="/api/career", tags=["Career Tools"])

ACTION_VERBS = {
    "built", "designed", "implemented", "automated", "analyzed", "optimised",
    "optimized", "reduced", "improved", "led", "launched", "created", "solved",
    "migrated", "deployed", "refactored", "engineered", "integrated", "increased",
    "delivered", "debugged", "tested",
}

LINKEDIN_KEYWORDS: Dict[str, List[str]] = {
    "data-analyst": ["sql", "excel", "power bi", "python", "pandas", "dashboard", "kpi", "analytics", "dax", "tableau"],
    "fullstack": ["react", "fastapi", "javascript", "node", "mongodb", "sql", "api", "git", "tailwind", "docker"],
    "ai-ml": ["python", "machine learning", "llm", "genai", "pandas", "nlp", "rag", "pytorch", "scikit", "api"],
    "business-analyst": ["excel", "sql", "kpi", "stakeholder", "requirements", "dashboard", "power bi", "forecasting", "reporting"],
}

CITY_MONTHLY_COL = {
    "metro": 28000,   # Bengaluru / Mumbai / Gurgaon approx fresher living cost
    "tier2": 15000,   # Bhopal / Indore / Jaipur / Pune outskirts approx
    "remote": 6000,   # WFH savings baseline
}


# ==================== 1. JOB APPLICATION KANBAN TRACKER ====================
@router.get("/jobs")
async def list_jobs(user: dict = Depends(get_current_user)):
    db = get_database()
    jobs = await db.job_applications.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("updated_at", -1).to_list(length=200)
    return {"ok": True, "jobs": jobs}


@router.post("/jobs", status_code=status.HTTP_201_CREATED)
async def create_job(payload: JobApplicationCreate, user: dict = Depends(get_current_user)):
    db = get_database()
    ts = now_iso()
    doc = {
        "id": f"job-{uuid.uuid4().hex[:8]}",
        "user_id": user["id"],
        **payload.model_dump(),
        "applied_date": ts[:10],
        "created_at": ts,
        "updated_at": ts,
    }
    await db.job_applications.insert_one(doc)
    doc.pop("_id", None)
    return {"ok": True, "job": doc}


@router.patch("/jobs/{job_id}")
async def update_job(
    job_id: str,
    payload: JobApplicationUpdate,
    user: dict = Depends(get_current_user),
):
    db = get_database()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields provided to update.")
    updates["updated_at"] = now_iso()
    res = await db.job_applications.update_one(
        {"id": job_id, "user_id": user["id"]},
        {"$set": updates},
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Job application not found.")
    job = await db.job_applications.find_one({"id": job_id, "user_id": user["id"]}, {"_id": 0})
    return {"ok": True, "job": job}


@router.delete("/jobs/{job_id}")
async def delete_job(job_id: str, user: dict = Depends(get_current_user)):
    db = get_database()
    res = await db.job_applications.delete_one({"id": job_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Job application not found.")
    return {"ok": True, "deleted": job_id}


# ==================== 2. POMODORO & 28-DAY STREAK HEATMAP ====================
def _build_heatmap_and_streak(sessions: List[dict]) -> dict:
    daily_minutes: Dict[str, int] = {}
    for s in sessions:
        d = s.get("date")
        if d:
            daily_minutes[d] = daily_minutes.get(d, 0) + int(s.get("minutes", 0))

    today = datetime.now(timezone.utc).date()
    days = []
    for offset in range(27, -1, -1):
        day = today - timedelta(days=offset)
        iso = day.isoformat()
        mins = daily_minutes.get(iso, 0)
        level = 0 if mins == 0 else 1 if mins < 25 else 2 if mins < 50 else 3 if mins < 90 else 4
        days.append({"date": iso, "minutes": mins, "level": level})

    # Compute consecutive streak ending today or yesterday
    streak = 0
    cursor = today if daily_minutes.get(today.isoformat(), 0) > 0 else today - timedelta(days=1)
    while daily_minutes.get(cursor.isoformat(), 0) > 0:
        streak += 1
        cursor -= timedelta(days=1)

    return {
        "heatmap": days,
        "streak_days": streak,
        "total_minutes": sum(daily_minutes.values()),
        "sessions_count": len(sessions),
    }


@router.get("/focus")
async def get_focus_history(user: dict = Depends(get_current_user)):
    db = get_database()
    sessions = await db.focus_sessions.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).limit(200).to_list(length=200)
    stats = _build_heatmap_and_streak(sessions)
    return {"ok": True, "sessions": sessions[:20], **stats}


@router.post("/focus", status_code=status.HTTP_201_CREATED)
async def log_focus_session(payload: FocusSessionCreate, user: dict = Depends(get_current_user)):
    db = get_database()
    ts = now_iso()
    date_str = payload.date or ts[:10]
    doc = {
        "id": f"foc-{uuid.uuid4().hex[:8]}",
        "user_id": user["id"],
        "date": date_str,
        "minutes": payload.minutes,
        "label": payload.label.strip() or "Deep Prep Session",
        "created_at": ts,
    }
    await db.focus_sessions.insert_one(doc)

    # Award 20 XP once per day for completing focus time
    xp_key = f"focus-{date_str}"
    fresh = await db.users.find_one({"id": user["id"]}, {"awarded_xp_keys": 1})
    xp_awarded = False
    if xp_key not in (fresh.get("awarded_xp_keys") or []):
        await db.users.update_one(
            {"id": user["id"]},
            {
                "$inc": {"xp": 20},
                "$addToSet": {"awarded_xp_keys": xp_key},
                "$set": {"badges.focus-habit": "Deep Work Builder", "updated_at": ts},
            },
        )
        xp_awarded = True

    sessions = await db.focus_sessions.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).limit(200).to_list(length=200)
    stats = _build_heatmap_and_streak(sessions)
    # Keep user streak synced to MongoDB
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"streak": max(1, stats["streak_days"]), "updated_at": ts}},
    )
    doc.pop("_id", None)
    return {"ok": True, "session": doc, "xp_awarded": xp_awarded, "sessions": sessions[:20], **stats}


@router.delete("/focus/{session_id}")
async def delete_focus_session(session_id: str, user: dict = Depends(get_current_user)):
    db = get_database()
    res = await db.focus_sessions.delete_one({"id": session_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Session not found.")
    return {"ok": True, "deleted": session_id}


# ==================== 3. STAR BEHAVIORAL INTERVIEW LAB ====================
def _score_star(payload: StarStoryCreate) -> dict:
    full_text = f"{payload.situation} {payload.task} {payload.action} {payload.result}".lower()
    words = len(full_text.split())
    score = 0
    tips: List[str] = []

    if len(payload.situation.split()) >= 12:
        score += 18
    else:
        tips.append("Add more context in Situation (project, team size, or constraint).")

    if len(payload.task.split()) >= 8:
        score += 17
    else:
        tips.append("Clarify your exact ownership/goal in the Task section.")

    used_verbs = sorted([v for v in ACTION_VERBS if re.search(rf"\b{v}\b", payload.action.lower())])
    if len(payload.action.split()) >= 18:
        score += 20
    else:
        tips.append("Expand Action with step-by-step decisions you personally executed.")

    if used_verbs:
        score += 15
    else:
        tips.append("Start Action bullets with strong verbs (built, automated, reduced, optimized).")

    has_metric = bool(re.search(r"\b\d+([.,]\d+)?\s*(%|x|ms|s|sec|min|hr|hrs|days|k|lakh|rows|users|\+)?\b", payload.result.lower()))
    if has_metric:
        score += 20
    else:
        tips.append("Quantify your Result with numbers (e.g., cut load time by 42%, served 500+ students).")

    if 65 <= words <= 240:
        score += 10
    elif words < 65:
        tips.append("Story feels brief — aim for 90–180 words (~60–90 seconds spoken).")
    else:
        tips.append("Trim filler details — interviewers prefer crisp answers under 220 words.")

    return {
        "score": min(100, score),
        "word_count": words,
        "action_verbs_used": used_verbs,
        "has_metric": has_metric,
        "tips": tips,
    }


@router.get("/star")
async def list_star_stories(user: dict = Depends(get_current_user)):
    db = get_database()
    stories = await db.star_stories.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).sort("updated_at", -1).to_list(length=50)
    return {"ok": True, "stories": stories}


@router.post("/star", status_code=status.HTTP_201_CREATED)
async def create_star_story(payload: StarStoryCreate, user: dict = Depends(get_current_user)):
    db = get_database()
    evaluation = _score_star(payload)
    ts = now_iso()
    doc = {
        "id": f"star-{uuid.uuid4().hex[:8]}",
        "user_id": user["id"],
        **payload.model_dump(),
        **evaluation,
        "updated_at": ts,
    }
    await db.star_stories.insert_one(doc)
    doc.pop("_id", None)
    return {"ok": True, "story": doc}


@router.delete("/star/{story_id}")
async def delete_star_story(story_id: str, user: dict = Depends(get_current_user)):
    db = get_database()
    res = await db.star_stories.delete_one({"id": story_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="STAR story not found.")
    return {"ok": True, "deleted": story_id}


# ==================== 4. LINKEDIN SEO OPTIMIZER ====================
@router.get("/linkedin-audit")
async def get_linkedin_audit(user: dict = Depends(get_current_user)):
    db = get_database()
    doc = await db.linkedin_audits.find_one({"user_id": user["id"]}, {"_id": 0})
    return {"ok": True, "audit": doc}


@router.post("/linkedin-audit")
async def run_linkedin_audit(
    payload: LinkedInAuditRequest,
    user: Optional[dict] = Depends(get_optional_user),
):
    keywords = LINKEDIN_KEYWORDS.get(payload.target_role) or LINKEDIN_KEYWORDS["data-analyst"]
    combined = f"{payload.headline} {payload.about} {payload.skills}".lower()
    matched = [k for k in keywords if k in combined]
    missing = [k for k in keywords if k not in combined]

    score = round((len(matched) / max(1, len(keywords))) * 55)
    tips: List[str] = []

    if len(payload.headline.strip()) >= 45 and "|" in payload.headline:
        score += 15
    else:
        tips.append("Structure your headline with '|' pipes: Role | Top 3 Skills | Proof/Outcome.")

    if len(payload.about.split()) >= 50:
        score += 15
    else:
        tips.append("Expand your About section to 60–150 words covering stack, 2 projects, and role goal.")

    if re.search(r"github|portfolio|linkedin\.com|email|@|open to|dm|reach out", combined):
        score += 10
    else:
        tips.append("Add a clear CTA in About (e.g., portfolio URL or 'Open to 2026 Intern/FTE roles').")

    if re.search(r"\b\d+[%+]?\b", payload.about):
        score += 5
    else:
        tips.append("Add at least 1 quantified metric (e.g., '3 deployed apps', '120+ SQL problems').")

    if missing:
        tips.append(f"Inject missing recruiter search keywords: {', '.join(missing[:5])}.")

    role_label = payload.target_role.replace("-", " ").title()
    top_skills = " · ".join([k.title() for k in keywords[:4]])
    suggested_headline = (
        f"Aspiring {role_label} | {top_skills} | Building Real-World Projects | Open to 2026 Roles"
    )

    result = {
        "target_role": payload.target_role,
        "headline": payload.headline.strip(),
        "about": payload.about.strip(),
        "skills": payload.skills.strip(),
        "score": min(100, score),
        "matched": matched,
        "missing": missing,
        "tips": tips,
        "suggested_headline": suggested_headline,
        "updated_at": now_iso(),
    }

    if user:
        db = get_database()
        await db.linkedin_audits.update_one(
            {"user_id": user["id"]},
            {"$set": {**result, "user_id": user["id"]}},
            upsert=True,
        )

    return {"ok": True, "audit": result}


# ==================== 5. DUAL OFFER COMPARATOR ====================
def _evaluate_offer(o: OfferProfile) -> dict:
    ctc_inr = o.ctc_lpa * 100000.0
    fixed_annual = ctc_inr * (1 - o.variable_pct / 100.0)
    variable_annual = ctc_inr - fixed_annual
    monthly_gross = fixed_annual / 12.0
    pf = min(1800.0, monthly_gross * 0.12)
    monthly_in_hand = max(0.0, monthly_gross - pf - 200.0)
    col_monthly = CITY_MONTHLY_COL[o.city_tier]
    monthly_savings = monthly_in_hand - col_monthly
    first_year_net = (monthly_savings * 12.0) + o.joining_bonus
    bond_penalty_score = min(18, o.bond_months * 0.75)
    composite_score = round(
        max(
            0,
            min(
                100,
                (first_year_net / 800000.0) * 55
                + (o.learning_score * 4.5)
                - bond_penalty_score,
            ),
        ),
        1,
    )
    return {
        "company": o.company,
        "ctc_lpa": o.ctc_lpa,
        "fixed_annual": round(fixed_annual),
        "variable_annual": round(variable_annual),
        "monthly_in_hand": round(monthly_in_hand),
        "est_monthly_col": col_monthly,
        "est_monthly_savings": round(monthly_savings),
        "first_year_net_value": round(first_year_net),
        "bond_months": o.bond_months,
        "city_tier": o.city_tier,
        "learning_score": o.learning_score,
        "composite_score": composite_score,
    }


@router.post("/compare-offers")
async def compare_offers(payload: OfferCompareRequest):
    a = _evaluate_offer(payload.offer_a)
    b = _evaluate_offer(payload.offer_b)
    if abs(a["composite_score"] - b["composite_score"]) < 1.5:
        winner = "tie"
        verdict = "Both offers are closely matched — prioritize team mentorship and product ownership."
    elif a["composite_score"] > b["composite_score"]:
        winner = "a"
        verdict = f"{a['company']} wins on savings-adjusted value, bond flexibility, and learning score."
    else:
        winner = "b"
        verdict = f"{b['company']} wins on savings-adjusted value, bond flexibility, and learning score."

    return {
        "ok": True,
        "offer_a": a,
        "offer_b": b,
        "winner": winner,
        "verdict": verdict,
    }
