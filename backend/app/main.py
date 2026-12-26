import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import close_mongo_connection, connect_to_mongo, get_database
from app.core.security import now_iso
from app.routers import (
    auth,
    career_tools,
    certificates,
    challenges,
    classes,
    cms,
    coupons,
    courses,
    doubts,
    media,
    orders,
    progress,
    referrals,
    resources,
    users,
)
from app.services.seed import seed_database

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("praviz.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db = await connect_to_mongo()
    await seed_database(db)
    logger.info("%s ready.", settings.APP_NAME)
    yield
    await close_mongo_connection()


app = FastAPI(
    title=settings.APP_NAME,
    description=(
        "Structured FastAPI + MongoDB backend for Praviz Technologies Campus. "
        "Founders: Pranjal Joshi & Syed Zaid Ali."
    ),
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount feature routers
app.include_router(auth.router)
app.include_router(courses.router)
app.include_router(coupons.router)
app.include_router(orders.router)
app.include_router(progress.router)
app.include_router(certificates.router)
app.include_router(doubts.router)
app.include_router(cms.router)
app.include_router(resources.router)
app.include_router(career_tools.router)
app.include_router(media.router)
app.include_router(users.router)
app.include_router(referrals.router)
app.include_router(classes.router)
app.include_router(challenges.router)


@app.get("/", tags=["Health"])
async def root():
    return {
        "service": settings.APP_NAME,
        "version": "2.0.0",
        "stack": "FastAPI + MongoDB (Motor)",
        "founders": ["Pranjal Joshi", "Syed Zaid Ali"],
        "docs": "/docs",
    }


@app.get("/api/health", tags=["Health"])
async def health_check():
    db = get_database()
    await db.command("ping")
    collections = {}
    for name in (
        "users",
        "courses",
        "coupons",
        "orders",
        "referrals",
        "live_classes",
        "certificates",
        "doubts",
        "events",
        "portfolio",
        "resources",
        "job_applications",
        "focus_sessions",
        "star_stories",
        "linkedin_audits",
        "praviz_media.files",
    ):
        collections[name] = await db[name].count_documents({})
    return {
        "status": "ok",
        "database": settings.MONGODB_DB_NAME,
        "collections": collections,
        "timestamp": now_iso(),
    }
