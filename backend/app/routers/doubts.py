import uuid

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import get_current_user, now_iso, require_permission
from app.models.schemas import DoubtCreateRequest, DoubtReplyRequest

router = APIRouter(prefix="/api/doubts", tags=["Doubts Wall"])


@router.get("")
async def list_doubts():
    db = get_database()
    doubts = await db.doubts.find({}, {"_id": 0, "upvoted_by": 0}).sort(
        [("pinned", -1), ("upvotes", -1), ("created_at", -1)]
    ).to_list(length=100)
    return {"ok": True, "doubts": doubts}


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_doubt(payload: DoubtCreateRequest, user: dict = Depends(get_current_user)):
    db = get_database()
    did = f"dbt-{uuid.uuid4().hex[:8]}"
    doc = {
        "id": did,
        "user_id": user["id"],
        "author": user.get("name", "Campus Student"),
        "college": (payload.college or user.get("college") or "Praviz Campus").strip(),
        "track": payload.track.strip(),
        "title": payload.title.strip(),
        "body": payload.body.strip(),
        "upvotes": 1,
        "upvoted_by": [user["id"]],
        "bounty_xp": payload.bounty_xp,
        "mentor_reply": "",
        "mentor_name": "",
        "solved": False,
        "pinned": False,
        "created_at": now_iso(),
    }
    await db.doubts.insert_one(doc)
    doc.pop("_id", None)
    doc.pop("upvoted_by", None)
    return {"ok": True, "doubt": doc}


@router.post("/{doubt_id}/upvote")
async def upvote_doubt(doubt_id: str, user: dict = Depends(get_current_user)):
    db = get_database()
    doubt = await db.doubts.find_one({"id": doubt_id})
    if not doubt:
        raise HTTPException(status_code=404, detail="Doubt not found.")

    upvoted_by = doubt.get("upvoted_by") or []
    if user["id"] in upvoted_by:
        await db.doubts.update_one(
            {"id": doubt_id},
            {"$inc": {"upvotes": -1}, "$pull": {"upvoted_by": user["id"]}},
        )
        toggled = False
    else:
        await db.doubts.update_one(
            {"id": doubt_id},
            {"$inc": {"upvotes": 1}, "$addToSet": {"upvoted_by": user["id"]}},
        )
        toggled = True

    updated = await db.doubts.find_one({"id": doubt_id}, {"_id": 0, "upvoted_by": 0})
    return {"ok": True, "upvoted": toggled, "doubt": updated}


@router.post("/{doubt_id}/reply")
async def mentor_reply(
    doubt_id: str,
    payload: DoubtReplyRequest,
    admin: dict = Depends(require_permission("doubts:moderate")),
):
    db = get_database()
    res = await db.doubts.update_one(
        {"id": doubt_id},
        {
            "$set": {
                "mentor_reply": payload.mentor_reply.strip(),
                "mentor_name": (payload.mentor_name or admin.get("name") or "Pranjal Joshi").strip(),
                "solved": True,
            }
        },
    )
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Doubt not found.")
    updated = await db.doubts.find_one({"id": doubt_id}, {"_id": 0, "upvoted_by": 0})
    return {"ok": True, "doubt": updated}


@router.post("/{doubt_id}/pin")
async def toggle_pin(doubt_id: str, _admin: dict = Depends(require_permission("doubts:moderate"))):
    db = get_database()
    doubt = await db.doubts.find_one({"id": doubt_id})
    if not doubt:
        raise HTTPException(status_code=404, detail="Doubt not found.")
    new_val = not bool(doubt.get("pinned", False))
    await db.doubts.update_one({"id": doubt_id}, {"$set": {"pinned": new_val}})
    return {"ok": True, "id": doubt_id, "pinned": new_val}


@router.delete("/{doubt_id}")
async def delete_doubt(doubt_id: str, _admin: dict = Depends(require_permission("doubts:moderate"))):
    db = get_database()
    res = await db.doubts.delete_one({"id": doubt_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Doubt not found.")
    return {"ok": True, "deleted": doubt_id}
