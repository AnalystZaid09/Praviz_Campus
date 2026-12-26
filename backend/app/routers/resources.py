import re
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.core.database import get_database
from app.core.security import get_current_user

router = APIRouter(prefix="/api/resources", tags=["Resources & Tools"])


class AtsCheckRequest(BaseModel):
    track: str = Field(default="data-analyst", max_length=40)
    resume_text: str = Field(..., min_length=15, max_length=20000)


class ScamScanRequest(BaseModel):
    sender_email: str = Field(default="", max_length=120)
    message_text: str = Field(..., min_length=15, max_length=10000)


class SqlCheckRequest(BaseModel):
    challenge_id: str = Field(..., max_length=32)
    query: str = Field(..., min_length=5, max_length=5000)


@router.get("")
async def get_all_resources(_user: dict = Depends(get_current_user)):
    db = get_database()
    docs = await db.resources.find({}, {"_id": 0}).to_list(length=50)
    bundle: Dict[str, object] = {d["key"]: d["value"] for d in docs}
    return {"ok": True, "resources": bundle}


@router.get("/{resource_key}")
async def get_resource_by_key(resource_key: str, _user: dict = Depends(get_current_user)):
    db = get_database()
    doc = await db.resources.find_one({"key": resource_key}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail=f"Resource '{resource_key}' not found.")
    return {"ok": True, "key": resource_key, "data": doc["value"]}


@router.post("/ats-check")
async def ats_check(payload: AtsCheckRequest, _user: dict = Depends(get_current_user)):
    db = get_database()
    kw_doc = await db.resources.find_one({"key": "ats_keywords"}, {"_id": 0})
    kw_map: Dict[str, List[str]] = (kw_doc or {}).get("value", {})
    keywords = kw_map.get(payload.track) or kw_map.get("data-analyst") or []
    text = payload.resume_text.lower()

    matched = [kw for kw in keywords if kw.lower() in text]
    missing = [kw for kw in keywords if kw.lower() not in text]
    score = round((len(matched) / max(1, len(keywords))) * 100)

    tips = []
    if not re.search(r"\b\d+[%+]?\b", payload.resume_text):
        tips.append("Add quantified impact metrics (e.g., improved report speed by 40%, analyzed 25K+ rows).")
    if "github" not in text and "linkedin" not in text:
        tips.append("Include live GitHub / LinkedIn / deployed portfolio URLs in your header.")
    if len(payload.resume_text.split()) < 80:
        tips.append("Your resume summary looks brief; add 2–3 project bullets with tool stack + KPI outcomes.")
    if missing:
        tips.append(f"Try weaving in top missing keywords naturally: {', '.join(missing[:5])}.")

    return {
        "ok": True,
        "track": payload.track,
        "score": score,
        "matched": matched,
        "missing": missing,
        "tips": tips,
    }


@router.post("/scam-scan")
async def scam_scan(payload: ScamScanRequest, _user: dict = Depends(get_current_user)):
    email = payload.sender_email.strip().lower()
    text = payload.message_text.lower()
    flags = []
    score = 100

    rules = [
        ("fee|deposit|registration charge|refundable|security amount|pay rs|upi|gpay|paytm", 40, "high", "Upfront Payment Demand", "Legitimate employers never charge registration, training, ID card, or laptop fees."),
        ("direct selection|without interview|guaranteed job|guaranteed internship|100% placement", 30, "high", "Too-Good-To-Be-True Promise", "Offers skipping interviews or guaranteeing jobs are classic internship scams."),
        ("telegram|whatsapp only|within 2 hours|urgent joining|limited seats today", 20, "medium", "Urgency & Off-Platform Chat", "Scammers push urgency and move chats to Telegram/WhatsApp to evade audit trails."),
        ("aadhaar|pan card|otp|bank password|cvv|pin", 35, "high", "Sensitive KYC/OTP Request", "Never share OTPs or full Aadhaar/PAN before verifying an official offer portal."),
    ]
    for pattern, penalty, severity, label, tip in rules:
        if re.search(pattern, text):
            score -= penalty
            flags.append({"severity": severity, "label": label, "tip": tip})

    if email and re.search(r"@(gmail|yahoo|outlook|hotmail|rediffmail)\.", email):
        score -= 15
        flags.append({
            "severity": "medium",
            "label": "Personal Email Domain",
            "tip": f"Sender uses '{email}' instead of a verified corporate domain.",
        })

    score = max(0, min(100, score))
    if score >= 80:
        verdict, tone = "Likely Genuine — Still Verify Domain", "emerald"
    elif score >= 50:
        verdict, tone = "Caution — Verify Before Sharing Docs", "amber"
    else:
        verdict, tone = "High Scam Risk — Do Not Pay!", "rose"

    return {
        "ok": True,
        "score": score,
        "verdict": verdict,
        "tone": tone,
        "flags": flags,
        "helpline": "Report scams to 1930 or cybercrime.gov.in",
    }


@router.post("/sql-check")
async def sql_check(payload: SqlCheckRequest, _user: dict = Depends(get_current_user)):
    db = get_database()
    doc = await db.resources.find_one({"key": "sql_challenges"}, {"_id": 0})
    challenges = (doc or {}).get("value") or []
    ch = next((c for c in challenges if c["id"] == payload.challenge_id), None)
    if not ch:
        raise HTTPException(status_code=404, detail="SQL challenge not found.")

    norm_q = re.sub(r"\s+", " ", payload.query.lower()).strip()
    required = ch.get("must_include") or []
    missing = [tok for tok in required if tok not in norm_q]
    passed = len(missing) == 0

    return {
        "ok": True,
        "passed": passed,
        "missing_keywords": missing,
        "message": (
            "Query passed all structural checks! Great SQL pattern."
            if passed
            else f"Almost there — check these required clauses/tokens: {', '.join(missing)}."
        ),
        "solution": ch.get("solution", "") if not passed else ch.get("solution", ""),
    }
