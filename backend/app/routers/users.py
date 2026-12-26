from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import (
    ROLE_PERMISSIONS,
    enrich_user_public,
    now_iso,
    require_permission,
    require_staff,
)
from app.models.schemas import UserRoleUpdateRequest

router = APIRouter(prefix="/api/users", tags=["Users & RBAC"])

ROLE_DESCRIPTIONS = {
    "student": "Access to free campus resources and personally purchased/subscribed courses only.",
    "mentor": "Can schedule Zoom/Meet online classes, moderate/reply/pin campus doubts, and view analytics summary.",
    "content_editor": "Can manage courses, events, portfolio case studies, GridFS media, and CMS branding.",
    "finance_manager": "Can manage coupons, view all orders/payments, and view analytics summary.",
    "super_admin": "Full access to every module including RBAC user role assignment and audit logs.",
}


@router.get("/roles")
async def list_roles(_actor: dict = Depends(require_staff)):
    roles = [
        {
            "role": role,
            "description": desc,
            "permissions": ROLE_PERMISSIONS.get(role, []),
        }
        for role, desc in ROLE_DESCRIPTIONS.items()
    ]
    return {"ok": True, "roles": roles}


@router.get("")
async def list_users(_actor: dict = Depends(require_permission("users:manage"))):
    db = get_database()
    raw_users = await db.users.find({}, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(length=500)
    return {"ok": True, "users": [enrich_user_public(u) for u in raw_users]}


@router.patch("/{user_id}/role")
async def update_user_role(
    user_id: str,
    payload: UserRoleUpdateRequest,
    actor: dict = Depends(require_permission("users:manage")),
):
    db = get_database()
    target = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    if not target:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    old_role = target.get("role", "student")
    new_role = payload.role

    # Prevent removing the last super_admin / admin
    if old_role in ("admin", "super_admin") and new_role not in ("super_admin",):
        admin_count = await db.users.count_documents({"role": {"$in": ["admin", "super_admin"]}})
        if admin_count <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote the last Super Admin account.",
            )

    ts = now_iso()
    await db.users.update_one(
        {"id": user_id},
        {"$set": {"role": new_role, "updated_at": ts}},
    )
    await db.audit_log.insert_one(
        {
            "action": "RBAC_ROLE_CHANGE",
            "actor": actor["email"],
            "detail": f"Changed {target['email']} role: {old_role} -> {new_role}",
            "created_at": ts,
        }
    )

    updated = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return {"ok": True, "user": enrich_user_public(updated)}
