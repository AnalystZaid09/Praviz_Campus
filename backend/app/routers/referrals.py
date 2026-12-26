import uuid
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.core.database import get_database
from app.core.security import (
    MAX_REFERRALS_PER_USER,
    REFERRAL_DISCOUNT_PERCENT,
    REFERRAL_REFUND_PERCENT,
    SUBSCRIPTION_IDS,
    get_current_user,
    has_active_subscription,
    now_iso,
    require_permission,
)

router = APIRouter(prefix="/api/referrals", tags=["Referrals & Cashback"])


class ReferralStatusUpdateRequest(BaseModel):
    refund_status: str = Field(..., pattern=r"^(pending_payout|refunded|rejected)$")
    payout_reference: str = Field(default="", max_length=120)


def _mask_email(email: str) -> str:
    if "@" not in email:
        return email
    local, domain = email.split("@", 1)
    if len(local) <= 2:
        return f"{local[0]}***@{domain}"
    return f"{local[:2]}***@{domain}"


async def ensure_user_referral_code(db, user: dict) -> Optional[str]:
    """Generate & persist a unique PVZ-REF-XXXXXX code if the user holds a subscription."""
    if not has_active_subscription(user.get("purchased_ids")):
        return None
    if user.get("referral_code"):
        return user["referral_code"]

    for _ in range(5):
        candidate = f"PVZ-REF-{uuid.uuid4().hex[:6].upper()}"
        if not await db.users.find_one({"referral_code": candidate}):
            await db.users.update_one(
                {"id": user["id"]},
                {"$set": {"referral_code": candidate, "updated_at": now_iso()}},
            )
            return candidate
    raise HTTPException(status_code=500, detail="Could not generate unique referral code.")


async def get_referrer_subscription_amount(db, referrer: dict) -> float:
    """Return the actual paid subscription price (falls back to catalog price for seeded/legacy)."""
    sub_order = await db.orders.find_one(
        {
            "user_id": referrer["id"],
            "payment_status": {"$in": ["paid", "paid_sandbox", "paid_free_coupon"]},
            "items.id": {"$in": list(SUBSCRIPTION_IDS)},
        },
        sort=[("total_amount", -1)],
    )
    if sub_order and float(sub_order.get("total_amount", 0)) > 0:
        return float(sub_order["total_amount"])

    # Fallback: highest owned subscription catalog price
    owned_subs = [pid for pid in (referrer.get("purchased_ids") or []) if pid in SUBSCRIPTION_IDS]
    if not owned_subs:
        return 0.0
    courses = await db.courses.find({"id": {"$in": owned_subs}}, {"price": 1}).to_list(length=10)
    return max((float(c.get("price", 0)) for c in courses), default=0.0)


@router.get("/me")
async def get_my_referrals(user: dict = Depends(get_current_user)):
    db = get_database()
    eligible = has_active_subscription(user.get("purchased_ids"))
    code = await ensure_user_referral_code(db, user) if eligible else None

    rows = await db.referrals.find(
        {"referrer_id": user["id"]}, {"_id": 0}
    ).sort("created_at", -1).to_list(length=20)

    valid_rows = [r for r in rows if r.get("refund_status") != "rejected"]
    used_slots = len(valid_rows)
    remaining_slots = max(0, MAX_REFERRALS_PER_USER - used_slots)

    pending_total = round(
        sum(float(r.get("refund_amount", 0)) for r in rows if r.get("refund_status") == "pending_payout"),
        2,
    )
    refunded_total = round(
        sum(float(r.get("refund_amount", 0)) for r in rows if r.get("refund_status") == "refunded"),
        2,
    )

    sub_amount = await get_referrer_subscription_amount(db, user) if eligible else 0.0
    per_referral_refund = round(sub_amount * (REFERRAL_REFUND_PERCENT / 100.0), 2)

    history = [
        {
            "id": r["id"],
            "referee_name": r.get("referee_name", "Student"),
            "referee_email_masked": _mask_email(r.get("referee_email", "")),
            "order_id": r["order_id"],
            "friend_discount": r.get("friend_discount", 0),
            "refund_amount": r.get("refund_amount", 0),
            "refund_status": r.get("refund_status", "pending_payout"),
            "payout_reference": r.get("payout_reference", ""),
            "created_at": r.get("created_at", ""),
        }
        for r in rows
    ]

    return {
        "ok": True,
        "eligible": eligible,
        "referral_code": code,
        "max_referrals": MAX_REFERRALS_PER_USER,
        "used_slots": used_slots,
        "remaining_slots": remaining_slots,
        "friend_discount_percent": REFERRAL_DISCOUNT_PERCENT,
        "referrer_refund_percent": REFERRAL_REFUND_PERCENT,
        "subscription_amount": sub_amount,
        "per_referral_refund": per_referral_refund,
        "max_total_refund": round(per_referral_refund * MAX_REFERRALS_PER_USER, 2),
        "pending_refund_total": pending_total,
        "refunded_total": refunded_total,
        "history": history,
    }


@router.get("/admin")
async def list_all_referrals(_actor: dict = Depends(require_permission("orders:view"))):
    db = get_database()
    rows = await db.referrals.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=200)
    pending_amount = round(
        sum(float(r.get("refund_amount", 0)) for r in rows if r.get("refund_status") == "pending_payout"),
        2,
    )
    refunded_amount = round(
        sum(float(r.get("refund_amount", 0)) for r in rows if r.get("refund_status") == "refunded"),
        2,
    )
    return {
        "ok": True,
        "referrals": rows,
        "summary": {
            "total_count": len(rows),
            "pending_amount": pending_amount,
            "refunded_amount": refunded_amount,
        },
    }


@router.patch("/{referral_id}/status")
async def update_referral_status(
    referral_id: str,
    payload: ReferralStatusUpdateRequest,
    actor: dict = Depends(require_permission("orders:view")),
):
    db = get_database()
    ref = await db.referrals.find_one({"id": referral_id}, {"_id": 0})
    if not ref:
        raise HTTPException(status_code=404, detail="Referral record not found.")

    ts = now_iso()
    await db.referrals.update_one(
        {"id": referral_id},
        {
            "$set": {
                "refund_status": payload.refund_status,
                "payout_reference": payload.payout_reference.strip(),
                "processed_by": actor["email"],
                "updated_at": ts,
            }
        },
    )
    await db.audit_log.insert_one(
        {
            "action": "REFERRAL_PAYOUT_UPDATE",
            "actor": actor["email"],
            "detail": (
                f"Referral {referral_id} ({ref.get('referrer_email')}) -> "
                f"{payload.refund_status} (₹{ref.get('refund_amount', 0)}, ref={payload.payout_reference})"
            ),
            "created_at": ts,
        }
    )
    updated = await db.referrals.find_one({"id": referral_id}, {"_id": 0})
    return {"ok": True, "referral": updated}
