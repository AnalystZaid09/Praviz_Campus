from fastapi import APIRouter, Depends, HTTPException

from app.core.database import get_database
from app.core.security import get_current_user, now_iso
from app.models.schemas import (
    AwardXPRequest,
    LessonProgressRequest,
    McqAnswerRequest,
    ToggleFlashcardRequest,
    ToggleRoadmapRequest,
)

router = APIRouter(prefix="/api/progress", tags=["Progress & XP"])


@router.get("")
async def get_my_progress(user: dict = Depends(get_current_user)):
    db = get_database()
    lessons = await db.lesson_progress.find(
        {"user_id": user["id"]}, {"_id": 0}
    ).to_list(length=500)
    fresh_user = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return {
        "ok": True,
        "lessons": lessons,
        "xp": fresh_user.get("xp", 0),
        "streak": fresh_user.get("streak", 1),
        "badges": fresh_user.get("badges", {}),
        "roadmap_done": fresh_user.get("roadmap_done", {}),
        "mastered_cards": fresh_user.get("mastered_cards", {}),
        "mcq_answers": fresh_user.get("mcq_answers", {}),
        "purchased_ids": fresh_user.get("purchased_ids", []),
    }


@router.post("/lesson")
async def save_lesson_progress(
    payload: LessonProgressRequest,
    user: dict = Depends(get_current_user),
):
    db = get_database()
    ts = now_iso()
    await db.lesson_progress.update_one(
        {"user_id": user["id"], "lesson_key": payload.lesson_key},
        {
            "$set": {
                "user_id": user["id"],
                "lesson_key": payload.lesson_key,
                "completed": payload.completed,
                "note": payload.note,
                "updated_at": ts,
            }
        },
        upsert=True,
    )
    return {"ok": True, "lesson_key": payload.lesson_key, "completed": payload.completed}


@router.post("/xp")
async def award_xp(payload: AwardXPRequest, user: dict = Depends(get_current_user)):
    db = get_database()
    key = payload.reason_key.strip().lower()
    fresh = await db.users.find_one({"id": user["id"]}, {"_id": 0, "xp": 1, "awarded_xp_keys": 1, "badges": 1})
    awarded_keys = fresh.get("awarded_xp_keys") or []

    if key in awarded_keys:
        return {
            "ok": True,
            "awarded": False,
            "message": "XP already claimed for this action.",
            "xp": fresh.get("xp", 0),
            "badges": fresh.get("badges", {}),
        }

    updates: dict = {
        "$inc": {"xp": payload.amount},
        "$addToSet": {"awarded_xp_keys": key},
        "$set": {"updated_at": now_iso()},
    }
    if payload.badge_name:
        updates["$set"][f"badges.{key}"] = payload.badge_name.strip()

    await db.users.update_one({"id": user["id"]}, updates)
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "xp": 1, "badges": 1})
    return {
        "ok": True,
        "awarded": True,
        "amount": payload.amount,
        "xp": updated.get("xp", 0),
        "badges": updated.get("badges", {}),
    }


@router.post("/roadmap")
async def toggle_roadmap(payload: ToggleRoadmapRequest, user: dict = Depends(get_current_user)):
    db = get_database()
    ts = now_iso()
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {f"roadmap_done.{payload.step_id}": payload.done, "updated_at": ts}},
    )
    xp_result = None
    if payload.done:
        xp_result = await award_xp(
            AwardXPRequest(amount=20, reason_key=f"roadmap-{payload.step_id}", badge_name="Roadmap Builder"),
            user=user,
        )
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "roadmap_done": 1, "xp": 1})
    return {"ok": True, "roadmap_done": updated.get("roadmap_done", {}), "xp": updated.get("xp", 0), "xp_event": xp_result}


@router.post("/flashcard")
async def toggle_flashcard(payload: ToggleFlashcardRequest, user: dict = Depends(get_current_user)):
    db = get_database()
    ts = now_iso()
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {f"mastered_cards.{payload.card_id}": payload.mastered, "updated_at": ts}},
    )
    xp_result = None
    if payload.mastered:
        xp_result = await award_xp(
            AwardXPRequest(amount=25, reason_key=f"flashcard-{payload.card_id}", badge_name="Flashcard Pro"),
            user=user,
        )
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "mastered_cards": 1, "xp": 1})
    return {"ok": True, "mastered_cards": updated.get("mastered_cards", {}), "xp": updated.get("xp", 0), "xp_event": xp_result}


@router.post("/mcq")
async def submit_mcq(payload: McqAnswerRequest, user: dict = Depends(get_current_user)):
    db = get_database()
    mcq_doc = await db.resources.find_one({"key": "mcqs"}, {"_id": 0})
    mcqs = (mcq_doc or {}).get("value") or []
    if payload.question_index >= len(mcqs):
        raise HTTPException(status_code=404, detail="MCQ question index out of range.")

    question = mcqs[payload.question_index]
    is_correct = payload.selected_index == int(question["ans"])
    await db.users.update_one(
        {"id": user["id"]},
        {
            "$set": {
                f"mcq_answers.{payload.question_index}": {
                    "selected": payload.selected_index,
                    "correct": is_correct,
                },
                "updated_at": now_iso(),
            }
        },
    )
    if is_correct:
        await award_xp(
            AwardXPRequest(
                amount=25,
                reason_key=f"mcq-{payload.question_index}",
                badge_name="Quiz Ace",
            ),
            user=user,
        )
    fresh = await db.users.find_one({"id": user["id"]}, {"_id": 0, "xp": 1, "mcq_answers": 1})
    return {
        "ok": True,
        "correct": is_correct,
        "correct_index": int(question["ans"]),
        "explanation": question.get("exp", ""),
        "xp": fresh.get("xp", 0),
        "mcq_answers": fresh.get("mcq_answers", {}),
    }


@router.get("/leaderboard")
async def get_leaderboard():
    db = get_database()
    rows = await db.users.find(
        {"role": {"$in": ["student", "mentor", "content_editor", "finance_manager", "admin", "super_admin"]}},
        {"_id": 0, "handle": 1, "name": 1, "college": 1, "xp": 1, "streak": 1, "badges": 1},
    ).sort("xp", -1).limit(20).to_list(length=20)
    return {"ok": True, "leaderboard": rows}
