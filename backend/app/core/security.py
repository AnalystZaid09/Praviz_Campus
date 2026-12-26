from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Set

import bcrypt
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.database import get_database

bearer_scheme = HTTPBearer(auto_error=False)

# -------------------- RBAC ROLES & PERMISSIONS --------------------
ALL_PERMISSIONS: List[str] = [
    "courses:manage",
    "classes:manage",
    "coupons:manage",
    "events:manage",
    "portfolio:manage",
    "media:manage",
    "cms:manage",
    "doubts:moderate",
    "orders:view",
    "analytics:view",
    "audit:view",
    "users:manage",
]

ROLE_PERMISSIONS: Dict[str, List[str]] = {
    "student": [],
    "mentor": ["classes:manage", "doubts:moderate", "analytics:view"],
    "content_editor": [
        "courses:manage",
        "classes:manage",
        "events:manage",
        "portfolio:manage",
        "media:manage",
        "cms:manage",
    ],
    "finance_manager": ["coupons:manage", "orders:view", "analytics:view"],
    "admin": list(ALL_PERMISSIONS),       # Legacy alias for full access
    "super_admin": list(ALL_PERMISSIONS),
}

ADMIN_ROLES: Set[str] = {"mentor", "content_editor", "finance_manager", "admin", "super_admin"}

# -------------------- SUBSCRIPTION / BUNDLE ENTITLEMENTS --------------------
BUNDLE_ENTITLEMENTS: Dict[str, List[str]] = {
    "pro-placement-pass": [
        "pro-placement-pass",
        "python-programming",
        "c-programming",
        "cpp-dsa",
        "data-analytics-mastery",
        "excel-dashboards",
        "sql-interview-pack",
        "ats-portfolio-kit",
    ],
    "placement-mega-bundle": [
        "placement-mega-bundle",
        "pro-placement-pass",
        "python-programming",
        "c-programming",
        "cpp-dsa",
        "data-analytics-mastery",
        "data-science-complete",
        "ml-dl-nlp-cv-deep-dive",
        "genai-agentic-ai",
        "python-genai-bootcamp",
        "excel-dashboards",
        "sql-interview-pack",
        "ats-portfolio-kit",
    ],
    "career-accelerator": [
        "career-accelerator",
        "placement-mega-bundle",
        "pro-placement-pass",
        "python-programming",
        "c-programming",
        "cpp-dsa",
        "data-analytics-mastery",
        "data-science-complete",
        "ml-dl-nlp-cv-deep-dive",
        "genai-agentic-ai",
        "python-genai-bootcamp",
        "excel-dashboards",
        "sql-interview-pack",
        "webinar-sunday",
        "ats-portfolio-kit",
    ],
}


SUBSCRIPTION_IDS: Set[str] = {
    "pro-placement-pass",
    "placement-mega-bundle",
    "career-accelerator",
}

MAX_REFERRALS_PER_USER: int = 3
REFERRAL_DISCOUNT_PERCENT: float = 15.0
REFERRAL_REFUND_PERCENT: float = 15.0


def has_active_subscription(purchased_ids: Optional[List[str]]) -> bool:
    return any(pid in SUBSCRIPTION_IDS for pid in (purchased_ids or []))


def get_role_permissions(role: str) -> List[str]:
    return list(ROLE_PERMISSIONS.get(role or "student", []))


def has_permission(user: Dict[str, Any], permission: str) -> bool:
    perms = get_role_permissions(user.get("role", "student"))
    return permission in perms


def is_admin_role(role: str) -> bool:
    return (role or "student") in ADMIN_ROLES


def compute_entitled_course_ids(purchased_ids: Optional[List[str]]) -> List[str]:
    entitled: Set[str] = set()
    for pid in purchased_ids or []:
        entitled.add(pid)
        for child_id in BUNDLE_ENTITLEMENTS.get(pid, []):
            entitled.add(child_id)
    return sorted(entitled)


def has_course_access(user: Dict[str, Any], course_id: str) -> bool:
    if has_permission(user, "courses:manage"):
        return True
    entitled = compute_entitled_course_ids(user.get("purchased_ids"))
    return course_id in entitled


def enrich_user_public(user: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not user:
        return None
    clean = {k: v for k, v in user.items() if k not in ("_id", "password_hash")}
    role = clean.get("role", "student")
    clean["permissions"] = get_role_permissions(role)
    clean["is_staff"] = is_admin_role(role)
    clean["entitled_ids"] = compute_entitled_course_ids(clean.get("purchased_ids"))
    clean["has_subscription"] = has_active_subscription(clean.get("purchased_ids"))
    return clean


# -------------------- PASSWORD & JWT HELPERS --------------------
def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(
            plain_password.encode("utf-8"),
            hashed_password.encode("utf-8"),
        )
    except ValueError:
        return False


def create_access_token(
    subject: str,
    role: str = "student",
    extra: Optional[Dict[str, Any]] = None,
) -> str:
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.JWT_EXPIRE_MINUTES)
    payload: Dict[str, Any] = {
        "sub": subject,
        "role": role,
        "exp": expire,
        "iat": datetime.now(timezone.utc),
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.JWT_SECRET, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        return jwt.decode(
            token,
            settings.JWT_SECRET,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except jwt.ExpiredSignatureError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired. Please sign in again.",
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        ) from exc


# -------------------- FASTAPI DEPENDENCIES --------------------
async def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Dict[str, Any]:
    if not credentials or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in to access the campus.",
        )
    payload = decode_access_token(credentials.credentials)
    email = payload.get("sub")
    if not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload.",
        )
    db = get_database()
    user = await db.users.find_one({"email": email}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found.",
        )
    return enrich_user_public(user)


async def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> Optional[Dict[str, Any]]:
    if not credentials or credentials.scheme.lower() != "bearer":
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        email = payload.get("sub")
        if not email:
            return None
        db = get_database()
        user = await db.users.find_one({"email": email}, {"_id": 0, "password_hash": 0})
        return enrich_user_public(user) if user else None
    except HTTPException:
        return None


def require_permission(permission: str):
    """Granular RBAC FastAPI dependency."""
    async def _checker(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
        if not has_permission(user, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Permission denied: requires '{permission}' privilege.",
            )
        return user
    return _checker


async def require_staff(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    if not is_admin_role(user.get("role", "student")):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin panel access requires a staff role.",
        )
    return user


async def require_admin(user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    if user.get("role") not in ("admin", "super_admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin privileges required.",
        )
    return user
