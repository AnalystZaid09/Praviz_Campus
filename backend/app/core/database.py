import logging
from typing import Optional

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING

from app.core.config import settings

logger = logging.getLogger("praviz.db")

_client: Optional[AsyncIOMotorClient] = None
_db: Optional[AsyncIOMotorDatabase] = None


async def connect_to_mongo() -> AsyncIOMotorDatabase:
    global _client, _db
    if _db is not None:
        return _db
    _client = AsyncIOMotorClient(
        settings.MONGODB_URI,
        serverSelectionTimeoutMS=5000,
    )
    _db = _client[settings.MONGODB_DB_NAME]
    await _client.admin.command("ping")
    await ensure_indexes(_db)
    logger.info("Connected to MongoDB database: %s", settings.MONGODB_DB_NAME)
    return _db


async def close_mongo_connection() -> None:
    global _client, _db
    if _client is not None:
        _client.close()
        _client = None
        _db = None
        logger.info("MongoDB connection closed.")


def get_database() -> AsyncIOMotorDatabase:
    if _db is None:
        raise RuntimeError("MongoDB connection has not been initialized.")
    return _db


async def ensure_indexes(db: AsyncIOMotorDatabase) -> None:
    await db.users.create_index([("email", ASCENDING)], unique=True)
    await db.users.create_index([("handle", ASCENDING)], unique=True)
    await db.users.create_index([("referral_code", ASCENDING)], unique=True, sparse=True)
    await db.users.create_index([("xp", DESCENDING)])

    await db.referrals.create_index([("id", ASCENDING)], unique=True)
    await db.referrals.create_index([("order_id", ASCENDING)], unique=True)
    await db.referrals.create_index([("referrer_id", ASCENDING), ("created_at", DESCENDING)])
    await db.referrals.create_index([("referee_id", ASCENDING)])

    await db.courses.create_index([("id", ASCENDING)], unique=True)
    await db.courses.create_index([("category", ASCENDING)])

    await db.coupons.create_index([("code", ASCENDING)], unique=True)

    await db.orders.create_index([("order_id", ASCENDING)], unique=True)
    await db.orders.create_index([("razorpay_order_id", ASCENDING)], sparse=True)
    await db.orders.create_index([("user_id", ASCENDING)])
    await db.orders.create_index([("created_at", DESCENDING)])

    await db.certificates.create_index([("cert_id", ASCENDING)], unique=True)
    await db.certificates.create_index([("user_id", ASCENDING)])

    await db.lesson_progress.create_index(
        [("user_id", ASCENDING), ("lesson_key", ASCENDING)], unique=True
    )

    await db.doubts.create_index([("id", ASCENDING)], unique=True)
    await db.doubts.create_index([("pinned", DESCENDING), ("upvotes", DESCENDING)])

    await db.cms_config.create_index([("key", ASCENDING)], unique=True)
    await db.events.create_index([("id", ASCENDING)], unique=True)
    await db.portfolio.create_index([("id", ASCENDING)], unique=True)
    await db.resources.create_index([("key", ASCENDING)], unique=True)
    await db.audit_log.create_index([("created_at", DESCENDING)])

    # Online Live Classes (Zoom / Google Meet)
    await db.live_classes.create_index([("id", ASCENDING)], unique=True)
    await db.live_classes.create_index([("scheduled_at", ASCENDING)])
    await db.live_classes.create_index([("course_id", ASCENDING)])

    # Tier 2: Weekly Challenges & Testimonials
    await db.challenges.create_index([("id", ASCENDING)], unique=True)
    await db.challenge_submissions.create_index(
        [("challenge_id", ASCENDING), ("user_id", ASCENDING)], unique=True
    )
    await db.testimonials.create_index([("id", ASCENDING)], unique=True)

    # Career Tools collections
    await db.job_applications.create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
    await db.job_applications.create_index([("id", ASCENDING)], unique=True)
    await db.focus_sessions.create_index([("user_id", ASCENDING), ("date", DESCENDING)])
    await db.star_stories.create_index([("user_id", ASCENDING), ("updated_at", DESCENDING)])
    await db.linkedin_audits.create_index([("user_id", ASCENDING)], unique=True)
