import hashlib
import hmac
import json
import logging
import uuid
from typing import Any, Dict, List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.config import settings
from app.core.database import get_database
from app.core.security import (
    MAX_REFERRALS_PER_USER,
    REFERRAL_REFUND_PERCENT,
    get_current_user,
    has_permission,
    now_iso,
)
from app.models.schemas import (
    OrderCheckoutRequest,
    RazorpayCreateOrderRequest,
    RazorpayVerifyPaymentRequest,
)
from app.routers.coupons import calculate_cart_pricing
from app.routers.referrals import ensure_user_referral_code, get_referrer_subscription_amount
from app.services.email import send_order_receipt_email, send_referral_earned_email

logger = logging.getLogger("praviz.orders")

router = APIRouter(prefix="/api/orders", tags=["Orders & Payments"])

RAZORPAY_ORDERS_URL = "https://api.razorpay.com/v1/orders"


def _compute_hmac_sha256(secret: str, payload: bytes) -> str:
    return hmac.new(secret.encode("utf-8"), payload, hashlib.sha256).hexdigest()


def _verify_payment_signature(
    razorpay_order_id: str,
    razorpay_payment_id: str,
    signature: str,
) -> bool:
    if not settings.RAZORPAY_KEY_SECRET.strip():
        return False
    message = f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8")
    expected = _compute_hmac_sha256(settings.RAZORPAY_KEY_SECRET.strip(), message)
    return hmac.compare_digest(expected, signature.strip())


def _verify_webhook_signature(raw_body: bytes, signature: str) -> bool:
    secret = settings.RAZORPAY_WEBHOOK_SECRET.strip()
    if not secret or not signature:
        return False
    expected = _compute_hmac_sha256(secret, raw_body)
    return hmac.compare_digest(expected, signature.strip())


def _build_order_doc(
    order_id: str,
    user: Dict[str, Any],
    pricing: Dict[str, Any],
    payment_method: str,
    payment_status: str,
    ts: str,
    customer_name: Optional[str] = None,
    customer_phone: Optional[str] = None,
    college: Optional[str] = None,
    razorpay_order_id: Optional[str] = None,
) -> Dict[str, Any]:
    total = float(pricing["total"])
    gst_amount = round(total - (total / 1.18), 2) if total > 0 else 0.0
    base_amount = round(total - gst_amount, 2) if total > 0 else 0.0
    return {
        "order_id": order_id,
        "user_id": user["id"],
        "student_name": (customer_name or user.get("name") or "Student").strip(),
        "student_email": user["email"],
        "student_phone": (customer_phone or "").strip(),
        "college": (college or user.get("college") or "").strip(),
        "items": [
            {
                "id": i["id"],
                "title": i["title"],
                "category": i["category"],
                "price": i["price"],
                "mrp": i["mrp"],
            }
            for i in pricing["items"]
        ],
        "subtotal": pricing["subtotal"],
        "discount": pricing["discount"],
        "base_amount": base_amount,
        "gst_amount": gst_amount,
        "total_amount": total,
        "amount_paise": int(round(total * 100)),
        "currency": "INR",
        "coupon_code": pricing["coupon_code"] or "",
        "referral_meta": pricing.get("referral_meta"),
        "payment_method": payment_method,
        "payment_status": payment_status,
        "razorpay_order_id": razorpay_order_id,
        "razorpay_payment_id": None,
        "verified_at": None,
        "created_at": ts,
        "updated_at": ts,
    }


async def _prepare_unowned_pricing(
    db,
    user: Dict[str, Any],
    course_ids: List[str],
    coupon_code: Optional[str],
) -> Dict[str, Any]:
    initial = await calculate_cart_pricing(db, course_ids=course_ids, coupon_code=coupon_code, user=user)
    items = initial["items"]
    if not items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No valid active courses found in checkout request.",
        )

    existing_owned = set(user.get("entitled_ids") or user.get("purchased_ids") or [])
    new_items = [i for i in items if i["id"] not in existing_owned]
    if not new_items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have access to all selected courses.",
        )

    return await calculate_cart_pricing(
        db,
        course_ids=[i["id"] for i in new_items],
        coupon_code=coupon_code,
        user=user,
    )


async def _mark_order_paid_and_unlock(
    db,
    order_doc: Dict[str, Any],
    payment_status: str,
    ts: str,
    razorpay_payment_id: Optional[str] = None,
    payment_method: Optional[str] = None,
    source: str = "verify",
) -> List[str]:
    purchased_ids = [item["id"] for item in (order_doc.get("items") or []) if item.get("id")]

    update_fields: Dict[str, Any] = {
        "payment_status": payment_status,
        "updated_at": ts,
    }
    if razorpay_payment_id:
        update_fields["razorpay_payment_id"] = razorpay_payment_id
    if payment_method:
        update_fields["payment_method"] = payment_method
    if not order_doc.get("verified_at"):
        update_fields["verified_at"] = ts

    await db.orders.update_one({"order_id": order_doc["order_id"]}, {"$set": update_fields})

    if purchased_ids:
        await db.users.update_one(
            {"id": order_doc["user_id"]},
            {
                "$addToSet": {"purchased_ids": {"$each": purchased_ids}},
                "$set": {"updated_at": ts},
            },
        )
        # If the buyer just purchased a subscription, eagerly generate their personal referral code
        buyer = await db.users.find_one({"id": order_doc["user_id"]}, {"_id": 0, "password_hash": 0})
        if buyer:
            await ensure_user_referral_code(db, buyer)

    # Record 15% referral cashback refund to referrer (strictly capped at 3 referrals, paid orders only, idempotent on order_id)
    ref_meta = order_doc.get("referral_meta")
    if (
        ref_meta
        and ref_meta.get("referrer_id")
        and ref_meta["referrer_id"] != order_doc["user_id"]
        and float(order_doc.get("total_amount", 0)) > 0
    ):
        already_recorded = await db.referrals.find_one({"order_id": order_doc["order_id"]})
        if not already_recorded:
            referrer_id = ref_meta["referrer_id"]
            used_slots = await db.referrals.count_documents(
                {"referrer_id": referrer_id, "refund_status": {"$ne": "rejected"}}
            )
            buyer_used_before = await db.referrals.find_one(
                {"referee_id": order_doc["user_id"], "refund_status": {"$ne": "rejected"}}
            )
            if used_slots < MAX_REFERRALS_PER_USER and not buyer_used_before:
                referrer = await db.users.find_one({"id": referrer_id}, {"_id": 0, "password_hash": 0})
                if referrer:
                    sub_amount = await get_referrer_subscription_amount(db, referrer)
                    refund_amount = round(sub_amount * (REFERRAL_REFUND_PERCENT / 100.0), 2)
                    ref_doc = {
                        "id": f"ref-{uuid.uuid4().hex[:8]}",
                        "referral_code": ref_meta.get("referral_code", ""),
                        "referrer_id": referrer_id,
                        "referrer_name": referrer.get("name", ""),
                        "referrer_email": referrer.get("email", ""),
                        "referee_id": order_doc["user_id"],
                        "referee_name": order_doc.get("student_name", "Student"),
                        "referee_email": order_doc.get("student_email", ""),
                        "order_id": order_doc["order_id"],
                        "order_total_paid": float(order_doc.get("total_amount", 0)),
                        "friend_discount": float(order_doc.get("discount", 0)),
                        "referrer_subscription_amount": sub_amount,
                        "refund_percent": REFERRAL_REFUND_PERCENT,
                        "refund_amount": refund_amount,
                        "refund_status": "pending_payout",
                        "payout_reference": "",
                        "created_at": ts,
                        "updated_at": ts,
                    }
                    await db.referrals.insert_one(ref_doc)
                    await db.users.update_one(
                        {"id": referrer_id},
                        {
                            "$set": {"updated_at": ts},
                        },
                    )
                    await db.audit_log.insert_one(
                        {
                            "action": "REFERRAL_REWARD_EARNED",
                            "actor": order_doc.get("student_email", source),
                            "detail": (
                                f"Referral {ref_meta.get('referral_code')} slot {used_slots + 1}/{MAX_REFERRALS_PER_USER}: "
                                f"{referrer.get('email')} earned ₹{refund_amount} (15% of ₹{sub_amount}) pending refund"
                            ),
                            "created_at": ts,
                        }
                    )
                    send_referral_earned_email(
                        referrer.get("name", "Member"),
                        referrer.get("email", ""),
                        refund_amount,
                        used_slots + 1,
                    )

    send_order_receipt_email(order_doc)
    await db.audit_log.insert_one(
        {
            "action": "ORDER_PAID",
            "actor": order_doc.get("student_email", source),
            "detail": (
                f"Order {order_doc['order_id']} marked {payment_status} via {source} "
                f"(payment={razorpay_payment_id or 'n/a'}, total=₹{order_doc.get('total_amount', 0)})"
            ),
            "created_at": ts,
        }
    )
    return purchased_ids


@router.get("/payment-config")
async def get_payment_config():
    """Return public payment configuration only (never expose secrets)."""
    return {
        "ok": True,
        "razorpay_enabled": settings.razorpay_enabled,
        "key_id": settings.RAZORPAY_KEY_ID.strip() if settings.razorpay_enabled else "",
        "mode": "razorpay" if settings.razorpay_enabled else "sandbox",
        "webhook_configured": bool(settings.RAZORPAY_WEBHOOK_SECRET.strip()),
    }


@router.post("/razorpay/create-order", status_code=status.HTTP_201_CREATED)
async def create_razorpay_order(
    payload: RazorpayCreateOrderRequest,
    user: dict = Depends(get_current_user),
):
    """Create a pending MongoDB order + live Razorpay order (or auto-unlock ₹0 coupon orders)."""
    db = get_database()
    pricing = await _prepare_unowned_pricing(db, user, payload.course_ids, payload.coupon_code)

    ts = now_iso()
    order_id = f"PVZ-ORD-{uuid.uuid4().hex[:8].upper()}"
    amount_paise = int(round(float(pricing["total"]) * 100))

    # Case 1: 100% discount coupon (e.g. FREEWEB on ₹99 webinar)
    if amount_paise <= 0:
        order_doc = _build_order_doc(
            order_id=order_id,
            user=user,
            pricing=pricing,
            payment_method="coupon",
            payment_status="paid_free_coupon",
            ts=ts,
            customer_name=payload.customer_name,
            customer_phone=payload.customer_phone,
            college=payload.college,
        )
        await db.orders.insert_one(order_doc)
        unlocked = await _mark_order_paid_and_unlock(
            db, order_doc, payment_status="paid_free_coupon", ts=ts, source="free_coupon"
        )
        order_doc.pop("_id", None)
        return {
            "ok": True,
            "auto_unlocked": True,
            "razorpay_enabled": settings.razorpay_enabled,
            "order": order_doc,
            "unlocked_ids": unlocked,
            "coupon_message": pricing["coupon_message"],
        }

    # Case 2: Razorpay keys not configured (tell frontend to use dev sandbox flow)
    if not settings.razorpay_enabled:
        return {
            "ok": True,
            "auto_unlocked": False,
            "razorpay_enabled": False,
            "message": "Razorpay keys are not configured. Using local sandbox checkout.",
        }

    # Case 3: Create real order in Razorpay REST API
    rzp_payload = {
        "amount": amount_paise,
        "currency": "INR",
        "receipt": order_id,
        "notes": {
            "order_id": order_id,
            "user_id": user["id"],
            "email": user["email"],
            "coupon": pricing["coupon_code"] or "",
        },
    }
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                RAZORPAY_ORDERS_URL,
                json=rzp_payload,
                auth=(settings.RAZORPAY_KEY_ID.strip(), settings.RAZORPAY_KEY_SECRET.strip()),
            )
    except httpx.RequestError as exc:
        logger.error("Razorpay network error: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Could not reach Razorpay API. Please try again shortly.",
        ) from exc

    if resp.status_code not in (200, 201):
        logger.error("Razorpay order creation failed (%s): %s", resp.status_code, resp.text)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Razorpay rejected order creation. Verify API keys and account status.",
        )

    rzp_order = resp.json()
    rzp_order_id = rzp_order.get("id")
    if not rzp_order_id:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Invalid response from Razorpay order API.",
        )

    order_doc = _build_order_doc(
        order_id=order_id,
        user=user,
        pricing=pricing,
        payment_method="razorpay",
        payment_status="pending",
        ts=ts,
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        college=payload.college,
        razorpay_order_id=rzp_order_id,
    )
    await db.orders.insert_one(order_doc)
    await db.audit_log.insert_one(
        {
            "action": "RAZORPAY_ORDER_CREATED",
            "actor": user["email"],
            "detail": f"Created {order_id} -> {rzp_order_id} (₹{pricing['total']})",
            "created_at": ts,
        }
    )

    order_doc.pop("_id", None)
    return {
        "ok": True,
        "auto_unlocked": False,
        "razorpay_enabled": True,
        "key_id": settings.RAZORPAY_KEY_ID.strip(),
        "order_id": order_id,
        "razorpay_order_id": rzp_order_id,
        "amount_paise": amount_paise,
        "currency": "INR",
        "prefill": {
            "name": order_doc["student_name"],
            "email": order_doc["student_email"],
            "contact": order_doc["student_phone"],
        },
        "order": order_doc,
        "coupon_message": pricing["coupon_message"],
    }


@router.post("/razorpay/verify")
async def verify_razorpay_payment(
    payload: RazorpayVerifyPaymentRequest,
    user: dict = Depends(get_current_user),
):
    """Verify Razorpay Checkout HMAC-SHA256 signature before unlocking courses."""
    if not settings.razorpay_enabled:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay is not configured on this server.",
        )

    db = get_database()
    order_doc = await db.orders.find_one({"order_id": payload.order_id})
    if not order_doc:
        raise HTTPException(status_code=404, detail="Order not found.")
    if order_doc.get("user_id") != user["id"] and not has_permission(user, "orders:view"):
        raise HTTPException(status_code=403, detail="Access denied for this order.")

    # Idempotency: if already marked paid (e.g., webhook arrived first), return success cleanly
    if order_doc.get("payment_status") == "paid":
        order_doc.pop("_id", None)
        return {
            "ok": True,
            "already_verified": True,
            "order": order_doc,
            "unlocked_ids": [i["id"] for i in order_doc.get("items", [])],
        }

    # Prevent order-swap replay attacks
    stored_rzp_id = order_doc.get("razorpay_order_id")
    if not stored_rzp_id or not hmac.compare_digest(stored_rzp_id, payload.razorpay_order_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Razorpay order ID mismatch.",
        )

    ts = now_iso()
    if not _verify_payment_signature(
        payload.razorpay_order_id,
        payload.razorpay_payment_id,
        payload.razorpay_signature,
    ):
        await db.audit_log.insert_one(
            {
                "action": "RAZORPAY_SIGNATURE_FAILED",
                "actor": user["email"],
                "detail": f"Invalid HMAC signature for order {payload.order_id}",
                "created_at": ts,
            }
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payment signature verification failed.",
        )

    unlocked = await _mark_order_paid_and_unlock(
        db,
        order_doc,
        payment_status="paid",
        ts=ts,
        razorpay_payment_id=payload.razorpay_payment_id,
        payment_method="razorpay",
        source="client_verify",
    )
    updated = await db.orders.find_one({"order_id": payload.order_id}, {"_id": 0})
    return {
        "ok": True,
        "already_verified": False,
        "order": updated,
        "unlocked_ids": unlocked,
    }


@router.post("/razorpay/webhook")
async def razorpay_webhook(request: Request):
    """Receive signed Razorpay webhook events (payment.captured, order.paid, payment.failed)."""
    if not settings.RAZORPAY_WEBHOOK_SECRET.strip():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="RAZORPAY_WEBHOOK_SECRET is not configured.",
        )

    raw_body = await request.body()
    signature = request.headers.get("X-Razorpay-Signature", "")
    if not _verify_webhook_signature(raw_body, signature):
        logger.warning("Rejected Razorpay webhook with invalid signature.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid webhook signature.",
        )

    try:
        event = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid JSON webhook body.") from exc

    db = get_database()
    event_id = request.headers.get("X-Razorpay-Event-Id", "").strip()
    event_type = str(event.get("event", "")).strip()
    ts = now_iso()

    # Deduplicate retried webhook deliveries
    if event_id:
        existing_evt = await db.audit_log.find_one({"action": "RAZORPAY_WEBHOOK", "event_id": event_id})
        if existing_evt:
            return {"ok": True, "duplicate": True, "event_id": event_id}

    payload_obj = event.get("payload") or {}
    payment_entity = ((payload_obj.get("payment") or {}).get("entity")) or {}
    order_entity = ((payload_obj.get("order") or {}).get("entity")) or {}

    rzp_order_id = payment_entity.get("order_id") or order_entity.get("id")
    rzp_payment_id = payment_entity.get("id")
    payment_method = payment_entity.get("method") or "razorpay"
    notes = payment_entity.get("notes") or order_entity.get("notes") or {}
    internal_order_id = notes.get("order_id")

    order_doc = None
    if rzp_order_id:
        order_doc = await db.orders.find_one({"razorpay_order_id": rzp_order_id})
    if not order_doc and internal_order_id:
        order_doc = await db.orders.find_one({"order_id": internal_order_id})

    await db.audit_log.insert_one(
        {
            "action": "RAZORPAY_WEBHOOK",
            "event_id": event_id,
            "event_type": event_type,
            "actor": "razorpay_webhook",
            "detail": (
                f"Event={event_type}, rzp_order={rzp_order_id}, "
                f"payment={rzp_payment_id}, matched={bool(order_doc)}"
            ),
            "created_at": ts,
        }
    )

    if not order_doc:
        # Return 200 so Razorpay does not keep retrying unrelated/test events
        return {"ok": True, "matched": False, "event_type": event_type}

    if event_type in ("payment.captured", "order.paid"):
        if order_doc.get("payment_status") != "paid":
            await _mark_order_paid_and_unlock(
                db,
                order_doc,
                payment_status="paid",
                ts=ts,
                razorpay_payment_id=rzp_payment_id,
                payment_method=f"razorpay_{payment_method}",
                source=f"webhook:{event_type}",
            )
    elif event_type == "payment.failed":
        if order_doc.get("payment_status") != "paid":
            reason = payment_entity.get("error_description") or "Payment failed"
            await db.orders.update_one(
                {"order_id": order_doc["order_id"]},
                {
                    "$set": {
                        "payment_status": "failed",
                        "failure_reason": str(reason)[:240],
                        "updated_at": ts,
                    }
                },
            )

    return {"ok": True, "matched": True, "event_type": event_type, "order_id": order_doc["order_id"]}


@router.post("/checkout", status_code=status.HTTP_201_CREATED)
async def checkout_order_sandbox(
    payload: OrderCheckoutRequest,
    user: dict = Depends(get_current_user),
):
    """Local dev sandbox checkout — automatically disabled when Razorpay or production is active."""
    if settings.razorpay_enabled or settings.APP_ENV.lower() == "production":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Direct sandbox checkout is disabled. Use /api/orders/razorpay/create-order.",
        )

    db = get_database()
    pricing = await _prepare_unowned_pricing(db, user, payload.course_ids, payload.coupon_code)

    ts = now_iso()
    order_id = f"PVZ-ORD-{uuid.uuid4().hex[:8].upper()}"
    order_doc = _build_order_doc(
        order_id=order_id,
        user=user,
        pricing=pricing,
        payment_method=payload.payment_method,
        payment_status="paid_sandbox",
        ts=ts,
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        college=payload.college,
    )
    await db.orders.insert_one(order_doc)
    unlocked = await _mark_order_paid_and_unlock(
        db, order_doc, payment_status="paid_sandbox", ts=ts, source="sandbox_checkout"
    )
    order_doc.pop("_id", None)
    return {
        "ok": True,
        "order": order_doc,
        "unlocked_ids": unlocked,
        "coupon_message": pricing["coupon_message"],
    }


@router.get("")
async def list_orders(user: dict = Depends(get_current_user)):
    db = get_database()
    filt = {} if has_permission(user, "orders:view") else {"user_id": user["id"]}
    orders = await db.orders.find(filt, {"_id": 0}).sort("created_at", -1).to_list(length=100)
    return {"ok": True, "orders": orders}


@router.get("/{order_id}")
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    db = get_database()
    order = await db.orders.find_one({"order_id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found.")
    if not has_permission(user, "orders:view") and order.get("user_id") != user["id"]:
        raise HTTPException(status_code=403, detail="Access denied.")
    return {"ok": True, "order": order}
