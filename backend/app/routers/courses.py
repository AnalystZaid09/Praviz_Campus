import re
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_database
from app.core.security import (
    get_current_user,
    has_course_access,
    now_iso,
    require_permission,
)
from app.models.schemas import CourseCreate, CourseUpdate

router = APIRouter(prefix="/api/courses", tags=["Courses"])


def _generate_course_modules(course: dict) -> list:
    """Build structured paid lesson modules from a course syllabus."""
    syllabus = course.get("syllabus") or []
    modules = [
        {
            "module_no": 1,
            "title": "Getting Started & Roadmap",
            "lessons": [
                {
                    "key": f"{course['id']}-m1-l1",
                    "title": course.get("lesson01") or "Course Orientation & Setup",
                    "duration": "22 min",
                    "type": "video",
                    "summary": course.get("desc", ""),
                    "preview": True,
                }
            ],
        }
    ]
    for idx, item in enumerate(syllabus, start=2):
        modules.append(
            {
                "module_no": idx,
                "title": item,
                "lessons": [
                    {
                        "key": f"{course['id']}-m{idx}-l1",
                        "title": f"Concept Deep Dive: {item}",
                        "duration": "35 min",
                        "type": "video",
                        "summary": f"Core walkthrough, real-world company examples, and hands-on dataset practice for {item}.",
                        "preview": False,
                    },
                    {
                        "key": f"{course['id']}-m{idx}-l2",
                        "title": f"Practice Assignment & Interview Drill — Module {idx}",
                        "duration": "25 min",
                        "type": "lab",
                        "summary": f"Solve graded exercises and mock interview questions covering {item}.",
                        "preview": False,
                    },
                ],
            }
        )
    return modules


@router.get("")
async def list_courses(
    category: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
    include_inactive: bool = Query(default=False),
):
    """Catalog metadata only — never returns locked paid lesson contents."""
    db = get_database()
    filt: dict = {}
    if not include_inactive:
        filt["active"] = True
    if category and category != "all":
        filt["category"] = category
    if q:
        filt["$or"] = [
            {"title": {"$regex": q.strip(), "$options": "i"}},
            {"desc": {"$regex": q.strip(), "$options": "i"}},
        ]
    courses = await db.courses.find(filt, {"_id": 0, "modules": 0}).sort("updated_at", -1).to_list(length=200)
    return {"ok": True, "courses": courses}


@router.get("/{course_id}")
async def get_course(course_id: str):
    db = get_database()
    course = await db.courses.find_one({"id": course_id}, {"_id": 0, "modules": 0})
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")
    return {"ok": True, "course": course}


@router.get("/{course_id}/content")
async def get_course_content(course_id: str, user: dict = Depends(get_current_user)):
    """STRICTLY GATED: returns full lessons only if user purchased the course or covering subscription."""
    db = get_database()
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")

    if not has_course_access(user, course_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Purchase this course or a Pro subscription to unlock its lessons.",
        )

    modules = course.get("modules") or _generate_course_modules(course)
    lesson_rows = await db.lesson_progress.find(
        {"user_id": user["id"], "lesson_key": {"$regex": f"^{re.escape(course_id)}-"}},
        {"_id": 0},
    ).to_list(length=500)
    completed_map = {r["lesson_key"]: bool(r.get("completed")) for r in lesson_rows}

    return {
        "ok": True,
        "course": course,
        "modules": modules,
        "completed_lessons": completed_map,
    }


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_course(
    payload: CourseCreate,
    actor: dict = Depends(require_permission("courses:manage")),
):
    db = get_database()
    if await db.courses.find_one({"id": payload.id}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Course id '{payload.id}' already exists.",
        )
    doc = {**payload.model_dump(), "updated_at": now_iso()}
    await db.courses.insert_one(doc)
    await db.audit_log.insert_one(
        {
            "action": "COURSE_CREATE",
            "actor": actor["email"],
            "detail": f"Created course {payload.id}",
            "created_at": doc["updated_at"],
        }
    )
    doc.pop("_id", None)
    return {"ok": True, "course": doc}


@router.put("/{course_id}")
async def update_course(
    course_id: str,
    payload: CourseUpdate,
    actor: dict = Depends(require_permission("courses:manage")),
):
    db = get_database()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields supplied to update.")
    updates["updated_at"] = now_iso()
    res = await db.courses.update_one({"id": course_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Course not found.")
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    await db.audit_log.insert_one(
        {
            "action": "COURSE_UPDATE",
            "actor": actor["email"],
            "detail": f"Updated course {course_id}",
            "created_at": updates["updated_at"],
        }
    )
    return {"ok": True, "course": course}


@router.delete("/{course_id}")
async def delete_course(
    course_id: str,
    actor: dict = Depends(require_permission("courses:manage")),
):
    db = get_database()
    res = await db.courses.delete_one({"id": course_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Course not found.")
    await db.audit_log.insert_one(
        {
            "action": "COURSE_DELETE",
            "actor": actor["email"],
            "detail": f"Deleted course {course_id}",
            "created_at": now_iso(),
        }
    )
    return {"ok": True, "deleted": course_id}
