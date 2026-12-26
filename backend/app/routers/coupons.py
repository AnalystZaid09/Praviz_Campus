from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import (
    MAX_REFERRALS_PER_USER,
    REFERRAL_DISCOUNT_PERCENT,
    get_optional_user,
    has_active_subscription,
    now_iso,
    require_permission,
)
from app.models.schemas import CouponCreate, CouponValidateRequest

router = APIRouter(prefix="/api/coupons", tags=["Coupons"])


async def calculate_cart_pricing(
    db,
    course_ids: List[str],
    coupon_code: Optional[str] = None,
    user: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    unique_ids = list(dict.fromkeys(cid.strip() for cid in course_ids if cid.strip()))
    if not unique_ids:
        return {
            "items": [],
            "subtotal": 0.0,
            "discount": 0.0,
            "total": 0.0,
            "coupon_code": None,
            "coupon_valid": False,
            "coupon_message": "",
            "is_referral": False,
            "referral_meta": None,
        }

    items = await db.courses.find(
        {"id": {"$in": unique_ids}, "active": True},
        {"_id": 0},
    ).to_list(length=50)

    subtotal = round(sum(float(item.get("price", 0)) for item in items), 2)
    discount = 0.0
    coupon_valid = False
    coupon_msg = ""
    is_referral = False
    referral_meta: Optional[Dict[str, Any]] = None
    norm_code = coupon_code.strip().upper() if coupon_code else None

    if norm_code:
        # 1. Check if this is a personal Subscription Referral Code (PVZ-REF-XXXXXX)
        if norm_code.startswith("PVZ-REF-"):
            is_referral = True
            referrer = await db.users.find_one({"referral_code": norm_code}, {"_id": 0, "password_hash": 0})
            if not referrer or not has_active_subscription(referrer.get("purchased_ids")):
                coupon_msg = f"Invalid or inactive referral code: {norm_code}."
            elif user and referrer["id"] == user["id"]:
                coupon_msg = "You cannot apply your own referral code."
            else:
                used_count = await db.referrals.count_documents(
                    {"referrer_id": referrer["id"], "refund_status": {"$ne": "rejected"}}
                )
                already_used_by_buyer = False
                if user:
                    already_used_by_buyer = bool(
                        await db.referrals.find_one(
                            {"referee_id": user["id"], "refund_status": {"$ne": "rejected"}}
                        )
                    )

                if used_count >= MAX_REFERRALS_PER_USER:
                    coupon_msg = f"This referral code has reached its {MAX_REFERRALS_PER_USER}-user limit."
                elif already_used_by_buyer:
                    coupon_msg = "You have already redeemed a referral discount on a previous order."
                else:
                    discount = round(min(subtotal, subtotal * (REFERRAL_DISCOUNT_PERCENT / 100.0)), 2)
                    coupon_valid = True
                    coupon_msg = (
                        f"Referral applied! You get {int(REFERRAL_DISCOUNT_PERCENT)}% OFF "
                        f"and {referrer.get('name', 'your referrer').split(' ')[0]} earns 15% cashback refund."
                    )
                    referral_meta = {
                        "referral_code": norm_code,
                        "referrer_id": referrer["id"],
                        "referrer_email": referrer["email"],
                        "referrer_name": referrer.get("name", "Praviz Member"),
                    }
        else:
            # 2. Standard promotional coupon lookup
            rule = await db.coupons.find_one({"code": norm_code, "active": True}, {"_id": 0})
            if not rule:
                coupon_msg = f"Invalid or inactive coupon code: {norm_code}."
            elif (
                norm_code == "XP30"
                and user
                and int(user.get("xp", 0)) < 150
                and user.get("role") not in ("admin", "super_admin")
            ):
                coupon_msg = f"Reach 150 XP to unlock XP30 (currently {int(user.get('xp', 0))} XP)."
            elif len(items) < int(rule.get("min_items", 0)):
                coupon_msg = f"Add at least {int(rule['min_items'])} items to use {norm_code}."
            elif subtotal < float(rule.get("min_order", 0)):
                needed = float(rule["min_order"]) - subtotal
                coupon_msg = f"Add ₹{round(needed)} more to apply {norm_code}."
            elif rule["type"] == "webinar":
                web_item = next((i for i in items if i["id"] == "webinar-sunday"), None)
                if web_item:
                    discount = min(subtotal, float(web_item["price"]))
                    coupon_valid = True
                    coupon_msg = f"Applied {norm_code}: Sunday Webinar is FREE!"
                else:
                    coupon_msg = "Add the Sunday Webinar (₹99) to cart to apply FREEWEB."
            elif rule["type"] == "percent":
                discount = round(min(subtotal, subtotal * (float(rule["value"]) / 100.0)), 2)
                coupon_valid = True
                coupon_msg = f"Applied {norm_code}: {int(rule['value'])}% OFF ({rule.get('label', '')})."
            elif rule["type"] == "flat":
                discount = round(min(subtotal, float(rule["value"])), 2)
                coupon_valid = True
                coupon_msg = f"Applied {norm_code}: ₹{int(discount)} OFF ({rule.get('label', '')})."

    total = round(max(0.0, subtotal - discount), 2)
    return {
        "items": items,
        "subtotal": subtotal,
        "discount": discount,
        "total": total,
        "coupon_code": norm_code if coupon_valid else None,
        "coupon_valid": coupon_valid,
        "coupon_message": coupon_msg,
        "is_referral": is_referral and coupon_valid,
        "referral_meta": referral_meta if coupon_valid else None,
    }


@router.get("")
async def list_coupons(include_inactive: bool = False):
    db = get_database()
    filt = {} if include_inactive else {"active": True}
    coupons = await db.coupons.find(filt, {"_id": 0}).sort("code", 1).to_list(length=100)
    return {"ok": True, "coupons": coupons}


@router.post("/validate")
async def validate_coupon(
    payload: CouponValidateRequest,
    user: Optional[dict] = Depends(get_optional_user),
):
    db = get_database()
    pricing = await calculate_cart_pricing(db, payload.course_ids, payload.code, user=user)
    return {"ok": True, **pricing}


@router.post("", status_code=status.HTTP_201_CREATED)
async def upsert_coupon(payload: CouponCreate, admin: dict = Depends(require_permission("coupons:manage"))):
    db = get_database()
    code = payload.code.strip().upper()
    doc = {
        **payload.model_dump(),
        "code": code,
        "updated_at": now_iso(),
    }
    await db.coupons.update_one({"code": code}, {"$set": doc}, upsert=True)
    await db.audit_log.insert_one(
        {
            "action": "COUPON_UPSERT",
            "actor": admin["email"],
            "detail": f"Saved coupon {code} ({payload.type} {payload.value})",
            "created_at": doc["updated_at"],
        }
    )
    return {"ok": True, "coupon": doc}


@router.delete("/{code}")
async def delete_coupon(code: str, admin: dict = Depends(require_permission("coupons:manage"))):
    db = get_database()
    norm = code.strip().upper()
    res = await db.coupons.delete_one({"code": norm})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Coupon not found.")
    return {"ok": True, "deleted": norm}
