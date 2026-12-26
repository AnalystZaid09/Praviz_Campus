import re
import uuid

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import (
    create_access_token,
    enrich_user_public,
    get_current_user,
    hash_password,
    now_iso,
    verify_password,
)
from app.models.schemas import (
    ChangePasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
)
from app.services.email import send_welcome_email

router = APIRouter(prefix="/api/auth", tags=["Auth"])


def _slugify_handle(name: str) -> str:
    base = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "student"
    return f"{base[:20]}-{uuid.uuid4().hex[:5]}"


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(payload: RegisterRequest):
    db = get_database()
    email = payload.email.lower().strip()
    if await db.users.find_one({"email": email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    ts = now_iso()
    user_doc = {
        "id": f"usr-{uuid.uuid4().hex[:10]}",
        "name": payload.name.strip(),
        "email": email,
        "handle": _slugify_handle(payload.name),
        "password_hash": hash_password(payload.password),
        "role": "student",
        "college": payload.college.strip(),
        "xp": 0,
        "streak": 1,
        "badges": {},
        "awarded_xp_keys": [],
        "purchased_ids": [],
        "roadmap_done": {},
        "mastered_cards": {},
        "mcq_answers": {},
        "created_at": ts,
        "updated_at": ts,
    }
    await db.users.insert_one(user_doc)
    send_welcome_email(user_doc["name"], email)
    token = create_access_token(subject=email, role="student", extra={"uid": user_doc["id"]})
    return {"ok": True, "access_token": token, "token_type": "bearer", "user": enrich_user_public(user_doc)}


@router.post("/login")
async def login(payload: LoginRequest):
    db = get_database()
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(
        subject=email,
        role=user.get("role", "student"),
        extra={"uid": user.get("id")},
    )
    return {"ok": True, "access_token": token, "token_type": "bearer", "user": enrich_user_public(user)}


@router.get("/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {"ok": True, "user": user}


@router.patch("/me")
async def update_me(payload: ProfileUpdateRequest, user: dict = Depends(get_current_user)):
    db = get_database()
    updates = {"updated_at": now_iso()}
    if payload.name is not None:
        updates["name"] = payload.name.strip()
    if payload.college is not None:
        updates["college"] = payload.college.strip()
    await db.users.update_one({"id": user["id"]}, {"$set": updates})
    updated = await db.users.find_one({"id": user["id"]}, {"_id": 0, "password_hash": 0})
    return {"ok": True, "user": enrich_user_public(updated)}


@router.post("/change-password")
async def change_password(
    payload: ChangePasswordRequest,
    user: dict = Depends(get_current_user),
):
    db = get_database()
    full_user = await db.users.find_one({"id": user["id"]})
    if not full_user or not verify_password(
        payload.current_password, full_user.get("password_hash", "")
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    await db.users.update_one(
        {"id": user["id"]},
        {"$set": {"password_hash": hash_password(payload.new_password), "updated_at": now_iso()}},
    )
    return {"ok": True, "message": "Password updated successfully."}
