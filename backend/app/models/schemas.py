from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, EmailStr, Field


# -------------------- Auth & Users --------------------
class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    college: str = Field(default="", max_length=120)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=80)
    college: Optional[str] = Field(default=None, max_length=120)


RoleName = Literal["student", "mentor", "content_editor", "finance_manager", "super_admin"]


class UserRoleUpdateRequest(BaseModel):
    role: RoleName


# -------------------- Courses --------------------
CourseCategory = Literal["course", "bundle", "webinar", "kit"]


class CourseCreate(BaseModel):
    id: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9-]+$")
    title: str = Field(..., min_length=3, max_length=160)
    category: CourseCategory = "course"
    badge: str = Field(default="NEW", max_length=40)
    price: float = Field(..., ge=0, le=1000000)
    mrp: float = Field(..., ge=0, le=1000000)
    level: str = Field(default="All Levels", max_length=60)
    duration: str = Field(default="Self-Paced", max_length=80)
    desc: str = Field(default="", max_length=1000)
    lesson01: str = Field(default="", max_length=200)
    syllabus: List[str] = Field(default_factory=list)
    modules: List[Dict[str, Any]] = Field(default_factory=list)
    active: bool = True


class CourseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=160)
    category: Optional[CourseCategory] = None
    badge: Optional[str] = Field(default=None, max_length=40)
    price: Optional[float] = Field(default=None, ge=0, le=1000000)
    mrp: Optional[float] = Field(default=None, ge=0, le=1000000)
    level: Optional[str] = Field(default=None, max_length=60)
    duration: Optional[str] = Field(default=None, max_length=80)
    desc: Optional[str] = Field(default=None, max_length=1000)
    lesson01: Optional[str] = Field(default=None, max_length=200)
    syllabus: Optional[List[str]] = None
    modules: Optional[List[Dict[str, Any]]] = None
    active: Optional[bool] = None


# -------------------- Coupons --------------------
CouponType = Literal["percent", "flat", "webinar"]


class CouponCreate(BaseModel):
    code: str = Field(..., min_length=3, max_length=32, pattern=r"^[A-Za-z0-9_-]+$")
    type: CouponType = "percent"
    value: float = Field(..., gt=0, le=100000)
    min_order: float = Field(default=0, ge=0, le=1000000)
    min_items: int = Field(default=0, ge=0, le=50)
    label: str = Field(default="", max_length=120)
    active: bool = True


class CouponValidateRequest(BaseModel):
    code: str = Field(..., min_length=1, max_length=32)
    course_ids: List[str] = Field(default_factory=list)


# -------------------- Orders --------------------
class OrderCheckoutRequest(BaseModel):
    course_ids: List[str] = Field(..., min_length=1, max_length=25)
    coupon_code: Optional[str] = Field(default=None, max_length=32)
    payment_method: Literal["upi", "card", "netbanking"] = "upi"
    customer_name: Optional[str] = Field(default=None, max_length=80)
    customer_phone: Optional[str] = Field(default=None, max_length=20)
    college: Optional[str] = Field(default=None, max_length=120)


class RazorpayCreateOrderRequest(BaseModel):
    course_ids: List[str] = Field(..., min_length=1, max_length=25)
    coupon_code: Optional[str] = Field(default=None, max_length=32)
    customer_name: Optional[str] = Field(default=None, max_length=80)
    customer_phone: Optional[str] = Field(default=None, max_length=20)
    college: Optional[str] = Field(default=None, max_length=120)


class RazorpayVerifyPaymentRequest(BaseModel):
    order_id: str = Field(..., min_length=4, max_length=64)
    razorpay_order_id: str = Field(..., min_length=4, max_length=64)
    razorpay_payment_id: str = Field(..., min_length=4, max_length=64)
    razorpay_signature: str = Field(..., min_length=16, max_length=256)


# -------------------- Progress & XP --------------------
class LessonProgressRequest(BaseModel):
    lesson_key: str = Field(..., min_length=1, max_length=100)
    completed: bool = True
    note: str = Field(default="", max_length=2000)


class AwardXPRequest(BaseModel):
    amount: int = Field(..., ge=1, le=500)
    reason_key: str = Field(..., min_length=1, max_length=80)
    badge_name: Optional[str] = Field(default=None, max_length=60)


class ToggleRoadmapRequest(BaseModel):
    step_id: str = Field(..., min_length=1, max_length=60)
    done: bool = True


class ToggleFlashcardRequest(BaseModel):
    card_id: str = Field(..., min_length=1, max_length=60)
    mastered: bool = True


class McqAnswerRequest(BaseModel):
    question_index: int = Field(..., ge=0, le=200)
    selected_index: int = Field(..., ge=0, le=10)


# -------------------- Certificates --------------------
class CertificateIssueRequest(BaseModel):
    track: str = Field(..., min_length=2, max_length=120)
    college: Optional[str] = Field(default="", max_length=120)


# -------------------- Doubts --------------------
class DoubtCreateRequest(BaseModel):
    track: str = Field(default="Placement", min_length=2, max_length=40)
    title: str = Field(..., min_length=5, max_length=180)
    body: str = Field(..., min_length=10, max_length=2000)
    bounty_xp: int = Field(default=25, ge=0, le=500)
    college: Optional[str] = Field(default=None, max_length=120)


class DoubtReplyRequest(BaseModel):
    mentor_reply: str = Field(..., min_length=2, max_length=4000)
    mentor_name: Optional[str] = Field(default=None, max_length=80)


# -------------------- CMS, Events & Portfolio --------------------
class EventCreate(BaseModel):
    id: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9-]+$")
    title: str = Field(..., min_length=3, max_length=160)
    date: str = Field(..., min_length=3, max_length=60)
    mode: str = Field(default="Live Online", max_length=60)
    fee: float = Field(default=0, ge=0, le=100000)
    description: str = Field(default="", max_length=1000)
    register_url: str = Field(default="", max_length=300)


class PortfolioCreate(BaseModel):
    id: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9-]+$")
    title: str = Field(..., min_length=3, max_length=160)
    category: str = Field(default="Analytics", max_length=60)
    client: str = Field(default="Praviz Lab", max_length=100)
    summary: str = Field(default="", max_length=1000)
    impact: str = Field(default="", max_length=200)


class CmsUpdateRequest(BaseModel):
    value: Dict[str, Any]


# -------------------- Career Tools --------------------
JobStage = Literal["wishlist", "applied", "oa", "interview", "offer", "rejected"]


class JobApplicationCreate(BaseModel):
    company: str = Field(..., min_length=2, max_length=100)
    role: str = Field(..., min_length=2, max_length=100)
    status: JobStage = "wishlist"
    ctc_lpa: Optional[float] = Field(default=None, ge=0, le=200)
    location: str = Field(default="", max_length=80)
    link: str = Field(default="", max_length=300)
    notes: str = Field(default="", max_length=1000)


class JobApplicationUpdate(BaseModel):
    company: Optional[str] = Field(default=None, min_length=2, max_length=100)
    role: Optional[str] = Field(default=None, min_length=2, max_length=100)
    status: Optional[JobStage] = None
    ctc_lpa: Optional[float] = Field(default=None, ge=0, le=200)
    location: Optional[str] = Field(default=None, max_length=80)
    link: Optional[str] = Field(default=None, max_length=300)
    notes: Optional[str] = Field(default=None, max_length=1000)


class FocusSessionCreate(BaseModel):
    minutes: int = Field(..., ge=1, le=180)
    label: str = Field(default="Deep Prep Session", max_length=100)
    date: Optional[str] = Field(default=None, pattern=r"^\d{4}-\d{2}-\d{2}$")


class StarStoryCreate(BaseModel):
    prompt_title: str = Field(..., min_length=3, max_length=160)
    situation: str = Field(..., min_length=10, max_length=1500)
    task: str = Field(..., min_length=10, max_length=1500)
    action: str = Field(..., min_length=15, max_length=2000)
    result: str = Field(..., min_length=10, max_length=1500)


class LinkedInAuditRequest(BaseModel):
    target_role: str = Field(default="data-analyst", max_length=40)
    headline: str = Field(..., min_length=5, max_length=220)
    about: str = Field(default="", max_length=3000)
    skills: str = Field(default="", max_length=1000)


class OfferProfile(BaseModel):
    company: str = Field(..., min_length=1, max_length=80)
    ctc_lpa: float = Field(..., gt=0, le=200)
    variable_pct: float = Field(default=10, ge=0, le=60)
    joining_bonus: float = Field(default=0, ge=0, le=5000000)
    bond_months: int = Field(default=0, ge=0, le=48)
    city_tier: Literal["metro", "tier2", "remote"] = "tier2"
    learning_score: int = Field(default=7, ge=1, le=10)


class OfferCompareRequest(BaseModel):
    offer_a: OfferProfile
    offer_b: OfferProfile


# -------------------- Online Live Classes (Zoom / Google Meet) --------------------
ClassPlatform = Literal["zoom", "google_meet"]
ClassStatus = Literal["scheduled", "live", "completed", "cancelled"]


class LiveClassCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=160)
    course_id: str = Field(default="free", min_length=2, max_length=64)
    platform: ClassPlatform = "google_meet"
    meeting_url: str = Field(..., min_length=12, max_length=500)
    passcode: str = Field(default="", max_length=64)
    mentor_name: str = Field(default="Pranjal Joshi", max_length=80)
    scheduled_at: str = Field(..., min_length=10, max_length=40)
    duration_minutes: int = Field(default=60, ge=15, le=360)
    status: ClassStatus = "scheduled"
    notes: str = Field(default="", max_length=1000)
    recording_url: str = Field(default="", max_length=500)
    notes_url: str = Field(default="", max_length=500)


class LiveClassUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=160)
    course_id: Optional[str] = Field(default=None, min_length=2, max_length=64)
    platform: Optional[ClassPlatform] = None
    meeting_url: Optional[str] = Field(default=None, min_length=12, max_length=500)
    passcode: Optional[str] = Field(default=None, max_length=64)
    mentor_name: Optional[str] = Field(default=None, max_length=80)
    scheduled_at: Optional[str] = Field(default=None, min_length=10, max_length=40)
    duration_minutes: Optional[int] = Field(default=None, ge=15, le=360)
    status: Optional[ClassStatus] = None
    notes: Optional[str] = Field(default=None, max_length=1000)
    recording_url: Optional[str] = Field(default=None, max_length=500)
    notes_url: Optional[str] = Field(default=None, max_length=500)


# -------------------- Tier 2: Weekly Challenges & Testimonials --------------------
class ChallengeCreate(BaseModel):
    id: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9-]+$")
    title: str = Field(..., min_length=3, max_length=160)
    track: str = Field(default="Python", max_length=60)
    difficulty: Literal["Easy", "Medium", "Hard"] = "Medium"
    prompt: str = Field(..., min_length=15, max_length=2000)
    required_keywords: List[str] = Field(default_factory=list)
    xp_reward: int = Field(default=50, ge=10, le=300)
    active: bool = True


class ChallengeSubmitRequest(BaseModel):
    solution: str = Field(..., min_length=10, max_length=5000)


class TestimonialCreate(BaseModel):
    id: str = Field(..., min_length=2, max_length=64, pattern=r"^[a-z0-9-]+$")
    name: str = Field(..., min_length=2, max_length=80)
    college: str = Field(default="", max_length=100)
    track: str = Field(default="Data Science", max_length=80)
    role_or_outcome: str = Field(default="", max_length=120)
    quote: str = Field(..., min_length=15, max_length=600)
    rating: int = Field(default=5, ge=1, le=5)
