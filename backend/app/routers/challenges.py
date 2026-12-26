import uuid

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import get_current_user, now_iso, require_permission
from app.models.schemas import ChallengeCreate, ChallengeSubmitRequest

router = APIRouter(prefix="/api/challenges", tags=["Weekly Challenges"])


@router.get("")
async def list_challenges(user: dict = Depends(get_current_user)):
    db = get_database()
    items = await db.challenges.find({"active": True}, {"_id": 0}).sort("updated_at", -1).to_list(length=50)
    my_subs = await db.challenge_submissions.find(
        {"user_id": user["id"]}, {"_id": 0, "challenge_id": 1}
    ).to_list(length=100)
    solved_set = {s["challenge_id"] for s in my_subs}

    result = []
    for ch in items:
        sub_count = await db.challenge_submissions.count_documents({"challenge_id": ch["id"]})
        result.append(
            {
                **ch,
                "solved": ch["id"] in solved_set,
                "submissions_count": sub_count,
            }
        )
    return {"ok": True, "challenges": result}


@router.post("/{challenge_id}/submit")
async def submit_challenge(
    challenge_id: str,
    payload: ChallengeSubmitRequest,
    user: dict = Depends(get_current_user),
):
    db = get_database()
    ch = await db.challenges.find_one({"id": challenge_id, "active": True}, {"_id": 0})
    if not ch:
        raise HTTPException(status_code=404, detail="Challenge not found.")

    norm = payload.solution.lower()
    required = [k.lower().strip() for k in (ch.get("required_keywords") or []) if k.strip()]
    missing = [k for k in required if k not in norm]
    if missing:
        return {
            "ok": True,
            "passed": False,
            "xp_awarded": 0,
            "message": f"Almost there! Include these key concepts/tokens: {', '.join(missing)}.",
        }

    existing = await db.challenge_submissions.find_one(
        {"challenge_id": challenge_id, "user_id": user["id"]}
    )
    ts = now_iso()
    xp_reward = int(ch.get("xp_reward", 50))
    if existing:
        return {
            "ok": True,
            "passed": True,
            "already_solved": True,
            "xp_awarded": 0,
            "message": "Challenge already completed! XP was already credited.",
        }

    await db.challenge_submissions.insert_one(
        {
            "id": f"sub-{uuid.uuid4().hex[:8]}",
            "challenge_id": challenge_id,
            "user_id": user["id"],
            "user_name": user.get("name", "Student"),
            "solution": payload.solution.strip()[:5000],
            "created_at": ts,
        }
    )
    await db.users.update_one(
        {"id": user["id"]},
        {
            "$inc": {"xp": xp_reward},
            "$addToSet": {"awarded_xp_keys": f"challenge-{challenge_id}"},
            "$set": {"badges.weekly-solver": "Weekly Challenge Solver", "updated_at": ts},
        },
    )
    return {
        "ok": True,
        "passed": True,
        "already_solved": False,
        "xp_awarded": xp_reward,
        "message": f"Solution accepted! +{xp_reward} XP awarded.",
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def upsert_challenge(
    payload: ChallengeCreate,
    _actor: dict = Depends(require_permission("classes:manage")),
):
    db = get_database()
    doc = {**payload.model_dump(), "updated_at": now_iso()}
    await db.challenges.update_one({"id": payload.id}, {"$set": doc}, upsert=True)
    return {"ok": True, "challenge": doc}


@router.delete("/{challenge_id}")
async def delete_challenge(
    challenge_id: str,
    _actor: dict = Depends(require_permission("classes:manage")),
):
    db = get_database()
    res = await db.challenges.delete_one({"id": challenge_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Challenge not found.")
    return {"ok": True, "deleted": challenge_id}
