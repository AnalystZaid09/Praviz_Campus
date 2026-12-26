from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_database
from app.core.security import now_iso, require_permission
from app.models.schemas import CmsUpdateRequest, EventCreate, PortfolioCreate, TestimonialCreate

router = APIRouter(prefix="/api/cms", tags=["CMS & Admin"])


@router.get("/branding")
async def get_branding():
    db = get_database()
    doc = await db.cms_config.find_one({"key": "branding"}, {"_id": 0})
    return {"ok": True, "branding": (doc or {}).get("value", {})}


@router.put("/branding")
async def update_branding(payload: CmsUpdateRequest, admin: dict = Depends(require_permission("cms:manage"))):
    db = get_database()
    ts = now_iso()
    await db.cms_config.update_one(
        {"key": "branding"},
        {"$set": {"key": "branding", "value": payload.value, "updated_at": ts}},
        upsert=True,
    )
    await db.audit_log.insert_one(
        {
            "action": "CMS_BRANDING_UPDATE",
            "actor": admin["email"],
            "detail": "Updated site branding & CMS config",
            "created_at": ts,
        }
    )
    return {"ok": True, "branding": payload.value, "updated_at": ts}


@router.get("/events")
async def list_events():
    db = get_database()
    events = await db.events.find({}, {"_id": 0}).to_list(length=100)
    return {"ok": True, "events": events}


@router.post("/events", status_code=status.HTTP_201_CREATED)
async def upsert_event(payload: EventCreate, _admin: dict = Depends(require_permission("events:manage"))):
    db = get_database()
    doc = {**payload.model_dump(), "updated_at": now_iso()}
    await db.events.update_one({"id": payload.id}, {"$set": doc}, upsert=True)
    return {"ok": True, "event": doc}


@router.delete("/events/{event_id}")
async def delete_event(event_id: str, _admin: dict = Depends(require_permission("events:manage"))):
    db = get_database()
    res = await db.events.delete_one({"id": event_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found.")
    return {"ok": True, "deleted": event_id}


@router.get("/portfolio")
async def list_portfolio():
    db = get_database()
    items = await db.portfolio.find({}, {"_id": 0}).to_list(length=100)
    return {"ok": True, "portfolio": items}


@router.post("/portfolio", status_code=status.HTTP_201_CREATED)
async def upsert_portfolio(payload: PortfolioCreate, _admin: dict = Depends(require_permission("portfolio:manage"))):
    db = get_database()
    doc = {**payload.model_dump(), "updated_at": now_iso()}
    await db.portfolio.update_one({"id": payload.id}, {"$set": doc}, upsert=True)
    return {"ok": True, "item": doc}


@router.delete("/portfolio/{item_id}")
async def delete_portfolio(item_id: str, _admin: dict = Depends(require_permission("portfolio:manage"))):
    db = get_database()
    res = await db.portfolio.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Portfolio item not found.")
    return {"ok": True, "deleted": item_id}


@router.get("/analytics/summary")
async def analytics_summary(_admin: dict = Depends(require_permission("analytics:view"))):
    db = get_database()
    rev_agg = await db.orders.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$total_amount"}, "count": {"$sum": 1}}}]
    ).to_list(length=1)
    revenue_inr = round(float(rev_agg[0]["total"]), 2) if rev_agg else 0.0
    orders_count = int(rev_agg[0]["count"]) if rev_agg else 0

    xp_agg = await db.users.aggregate(
        [{"$group": {"_id": None, "total_xp": {"$sum": "$xp"}, "students": {"$sum": 1}}}]
    ).to_list(length=1)
    total_xp = int(xp_agg[0]["total_xp"]) if xp_agg else 0
    users_count = int(xp_agg[0]["students"]) if xp_agg else 0

    top_student = await db.users.find_one(
        {"role": "student"},
        {"_id": 0, "name": 1, "xp": 1, "college": 1},
        sort=[("xp", -1)],
    )

    return {
        "ok": True,
        "summary": {
            "orders_count": orders_count,
            "revenue_inr": revenue_inr,
            "courses_count": await db.courses.count_documents({}),
            "active_coupons": await db.coupons.count_documents({"active": True}),
            "certificates_issued": await db.certificates.count_documents({}),
            "users_count": users_count,
            "total_xp": total_xp,
            "lessons_completed": await db.lesson_progress.count_documents({"completed": True}),
            "doubts_count": await db.doubts.count_documents({}),
            "top_student": top_student,
            "server_time": now_iso(),
        },
    }


@router.get("/audit-log")
async def get_audit_log(_admin: dict = Depends(require_permission("audit:view"))):
    db = get_database()
    logs = await db.audit_log.find({}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(length=50)
    return {"ok": True, "logs": logs}


@router.get("/testimonials")
async def list_testimonials():
    db = get_database()
    items = await db.testimonials.find({}, {"_id": 0}).sort("updated_at", -1).to_list(length=50)
    return {"ok": True, "testimonials": items}


@router.post("/testimonials", status_code=status.HTTP_201_CREATED)
async def upsert_testimonial(
    payload: TestimonialCreate,
    _admin: dict = Depends(require_permission("cms:manage")),
):
    db = get_database()
    doc = {**payload.model_dump(), "updated_at": now_iso()}
    await db.testimonials.update_one({"id": payload.id}, {"$set": doc}, upsert=True)
    return {"ok": True, "testimonial": doc}


@router.delete("/testimonials/{item_id}")
async def delete_testimonial(
    item_id: str,
    _admin: dict = Depends(require_permission("cms:manage")),
):
    db = get_database()
    res = await db.testimonials.delete_one({"id": item_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Testimonial not found.")
    return {"ok": True, "deleted": item_id}
