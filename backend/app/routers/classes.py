import uuid
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import (
    get_current_user,
    has_course_access,
    has_permission,
    now_iso,
    require_permission,
)
from app.models.schemas import LiveClassCreate, LiveClassUpdate

router = APIRouter(prefix="/api/classes", tags=["Online Live Classes"])


def _validate_meeting_url(url: str, platform: str) -> str:
    clean = (url or "").strip()
    parsed = urlparse(clean)
    if parsed.scheme != "https" or not parsed.netloc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Meeting link must be a valid https:// URL.",
        )
    host = parsed.netloc.lower()
    if platform == "zoom" and "zoom.us" not in host:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Zoom class links must use a zoom.us domain.",
        )
    if platform == "google_meet" and host not in ("meet.google.com", "www.meet.google.com"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google Meet links must use meet.google.com.",
        )
    return clean


def _can_join_class(user: dict, class_doc: dict) -> bool:
    if has_permission(user, "classes:manage"):
        return True
    course_id = class_doc.get("course_id", "free")
    if course_id == "free":
        return True
    return has_course_access(user, course_id)


def _sanitize_for_student(class_doc: dict, user: dict) -> dict:
    allowed = _can_join_class(user, class_doc)
    out = {k: v for k, v in class_doc.items() if k not in ("_id", "joined_user_ids")}
    out["has_access"] = allowed
    if not allowed:
        # Never leak paid Zoom / Google Meet URLs or passcodes to unentitled users
        out["meeting_url"] = None
        out["passcode"] = ""
    return out


@router.get("")
async def list_classes_for_student(user: dict = Depends(get_current_user)):
    db = get_database()
    docs = await db.live_classes.find({}, {"_id": 0}).sort("scheduled_at", 1).to_list(length=200)
    return {
        "ok": True,
        "classes": [_sanitize_for_student(d, user) for d in docs],
    }


@router.get("/admin")
async def list_classes_admin(_actor: dict = Depends(require_permission("classes:manage"))):
    db = get_database()
    docs = await db.live_classes.find({}, {"_id": 0}).sort("scheduled_at", 1).to_list(length=200)
    return {"ok": True, "classes": docs}


@router.get("/{class_id}/join")
async def join_class(class_id: str, user: dict = Depends(get_current_user)):
    db = get_database()
    doc = await db.live_classes.find_one({"id": class_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Online class not found.")
    if doc.get("status") == "cancelled":
        raise HTTPException(status_code=400, detail="This class has been cancelled.")
    if not _can_join_class(user, doc):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Enroll in the linked course or subscription to unlock this live class link.",
        )

    ts = now_iso()
    await db.live_classes.update_one(
        {"id": class_id},
        {"$inc": {"join_count": 1}, "$addToSet": {"joined_user_ids": user["id"]}},
    )
    await db.audit_log.insert_one(
        {
            "action": "CLASS_JOIN",
            "actor": user["email"],
            "detail": f"Joined online class {class_id} ({doc['platform']})",
            "created_at": ts,
        }
    )
    return {
        "ok": True,
        "id": doc["id"],
        "title": doc["title"],
        "platform": doc["platform"],
        "meeting_url": doc["meeting_url"],
        "passcode": doc.get("passcode", ""),
        "status": doc.get("status", "scheduled"),
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_class(
    payload: LiveClassCreate,
    actor: dict = Depends(require_permission("classes:manage")),
):
    validated_url = _validate_meeting_url(payload.meeting_url, payload.platform)
    db = get_database()
    ts = now_iso()
    doc = {
        "id": f"cls-{uuid.uuid4().hex[:8]}",
        **payload.model_dump(),
        "meeting_url": validated_url,
        "join_count": 0,
        "joined_user_ids": [],
        "created_by": actor["email"],
        "updated_at": ts,
    }
    await db.live_classes.insert_one(doc)
    await db.audit_log.insert_one(
        {
            "action": "CLASS_CREATE",
            "actor": actor["email"],
            "detail": f"Scheduled {payload.platform} class '{payload.title}' ({payload.course_id})",
            "created_at": ts,
        }
    )
    doc.pop("_id", None)
    return {"ok": True, "live_class": doc}


@router.put("/{class_id}")
async def update_class(
    class_id: str,
    payload: LiveClassUpdate,
    actor: dict = Depends(require_permission("classes:manage")),
):
    db = get_database()
    existing = await db.live_classes.find_one({"id": class_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Online class not found.")

    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields supplied to update.")

    next_platform = updates.get("platform", existing.get("platform", "google_meet"))
    if "meeting_url" in updates or "platform" in updates:
        next_url = updates.get("meeting_url", existing.get("meeting_url", ""))
        updates["meeting_url"] = _validate_meeting_url(next_url, next_platform)

    updates["updated_at"] = now_iso()
    await db.live_classes.update_one({"id": class_id}, {"$set": updates})
    await db.audit_log.insert_one(
        {
            "action": "CLASS_UPDATE",
            "actor": actor["email"],
            "detail": f"Updated class {class_id} ({list(updates.keys())})",
            "created_at": updates["updated_at"],
        }
    )
    updated = await db.live_classes.find_one({"id": class_id}, {"_id": 0})
    return {"ok": True, "live_class": updated}


@router.delete("/{class_id}")
async def delete_class(
    class_id: str,
    actor: dict = Depends(require_permission("classes:manage")),
):
    db = get_database()
    res = await db.live_classes.delete_one({"id": class_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Online class not found.")
    await db.audit_log.insert_one(
        {
            "action": "CLASS_DELETE",
            "actor": actor["email"],
            "detail": f"Deleted class {class_id}",
            "created_at": now_iso(),
        }
    )
    return {"ok": True, "deleted": class_id}
