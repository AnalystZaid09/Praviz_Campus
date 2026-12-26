# Praviz Technologies Campus — React + FastAPI + MongoDB

**Founders:** Pranjal Joshi & Syed Zaid Ali  
**Brand Palette:** Navy `#071A36` · Cyan `#00B4D8` · Amber `#F59E0B`

The legacy single-file HTML/SQLite prototype remains untouched in the root folder as reference, while the new production-structured full-stack app lives in `backend/` and `frontend/`.

---

## Project Structure

```text
praviz_campus/
├── backend/                     # Python FastAPI + MongoDB (Motor async)
│   ├── app/
│   │   ├── core/                # config.py, database.py, security.py (JWT + bcrypt + RBAC)
│   │   ├── models/              # schemas.py (Pydantic v2 validation)
│   │   ├── routers/             # auth, courses, coupons, orders, progress,
│   │   │                        # certificates, doubts, cms, resources, career_tools, media
│   │   ├── services/            # seed.py (idempotent initial data)
│   │   └── main.py              # FastAPI entry point & lifespan hook
│   ├── .env.example
│   └── requirements.txt
├── frontend/                    # React 18 + Vite + Tailwind CSS
│   ├── src/
│   │   ├── api/client.js        # Axios client + Bearer JWT interceptor
│   │   ├── components/          # Navbar, Footer, CartDrawer, AuthModal, CourseCard, ProtectedRoute
│   │   │   ├── admin/           # EventsAdminTab, PortfolioAdminTab, MediaVaultAdminTab (GridFS)
│   │   │   └── tools/           # StarLab, OfferComparator, LinkedInSeo, JobKanban, PomodoroHeatmap
│   │   ├── context/             # AuthContext, CartContext, ToastContext
│   │   ├── pages/               # Home, Store, Resources, Tools, Dashboard, About, Admin
│   │   ├── utils/format.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
└── docker-compose.yml           # Optional MongoDB 7 + Backend containers
```

---

## Local Setup & Run Instructions

### 1. Start MongoDB
Use a local MongoDB instance on `mongodb://localhost:27017`, a MongoDB Atlas URI, or Docker:
```bash
docker compose up -d mongodb
```

### 2. Start the FastAPI Backend
```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```
- API Docs (Swagger UI): `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/health`
- First startup automatically creates indexes and seeds courses, coupons, doubts, resources, events, portfolio, branding, demo student, and the admin account from `.env`.

### 3. Copy Brand Images (Optional — UI has SVG fallback)
```powershell
mkdir frontend\public\assets
copy assets\* frontend\public\assets\
```

### 4. Start the React Frontend
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (Vite proxies `/api/*` directly to `http://127.0.0.1:8000`).

---

## Route Architecture & Access Control

### 1. Public Company Website (Unauthenticated)
- `/` — Public Home, Vision, Free vs Paid tier overview, Events & Program teasers
- `/about` — Company Details, Founders (Pranjal Joshi & Syed Zaid Ali), Portfolio

### 2. Main Campus Website (`/campus/*` — Requires Login / Registration)
- `/campus` — Campus Home Hub (Free tier tools + Unlocked vs Locked courses)
- `/campus/resources` — **Free Resources** (Cheat Sheets, Roadmaps, Project Blueprints, PDF Brochures, FAQs) — API-gated by `get_current_user`
- `/campus/tools` — **11 Career Tools** (ATS Checker, SQL Arena, Scam Shield, STAR Lab, Offer Comparator, LinkedIn SEO, Job Kanban, Pomodoro & 28-Day Streak, MCQs, Flashcards, CTC X-Ray)
- `/campus/store` — Browse & buy courses / Pro subscriptions (Razorpay + Coupons)
- `/campus/portal` — Student Portal (My Courses, Certificates, Doubts Wall, Leaderboard, Orders)
- `/campus/courses/:courseId` — **Course Player (Strictly Gated)**: `GET /api/courses/{id}/content` returns `403 Forbidden` unless the user owns that course or a covering bundle/subscription (`pro-placement-pass`, `placement-mega-bundle`, `career-accelerator`).

### 3. Dedicated Admin Console (`/admin-console` — Separate Layout + RBAC)
- `/admin-console/login` — Dedicated Staff Login (students are rejected)
- `/admin-console` — Isolated sidebar admin portal with tabs dynamically filtered by **RBAC permissions**:

| Role | Seeded Demo Account | Permissions |
| :--- | :--- | :--- |
| `student` | `aarav@campus.demo` (`Student@2026`) | Free campus + own purchased/subscribed courses only |
| `mentor` | `mentor@praviztechnologies.in` (`Staff@2026`) | `doubts:moderate`, `analytics:view` |
| `content_editor` | `editor@praviztechnologies.in` (`Staff@2026`) | `courses:manage`, `events:manage`, `portfolio:manage`, `media:manage`, `cms:manage` |
| `finance_manager` | `finance@praviztechnologies.in` (`Staff@2026`) | `coupons:manage`, `orders:view`, `analytics:view` |
| `super_admin` | Configured via `backend/.env` | All permissions + `users:manage` (Users & RBAC tab) + `audit:view` |

## Online Live Classes (Zoom & Google Meet)
- Campus runs **100% online live classes** managed from `/admin-console` → **Online Classes** (`classes:manage` permission: `mentor`, `content_editor`, `super_admin`).
- Students view schedules at `/campus/classes` (plus the next live class banner on `/campus`).
- **Strict server-side link protection:** `meeting_url` and `passcode` are stripped for unentitled students on `GET /api/classes`, and `GET /api/classes/{id}/join` returns `403 Forbidden` unless the class is `free` or the student owns the linked course/subscription. Every join click is tracked (`join_count` + `audit_log`).

## Subscription Referral Cashback System (3 × 15%)
- Any user holding a **subscription bundle** (`pro-placement-pass`, `placement-mega-bundle`, `career-accelerator`) receives a unique personal referral code (`PVZ-REF-XXXXXX`) and shareable link (`/?ref=PVZ-REF-XXXXXX`).
- **Friend's reward:** 15% instant discount on checkout (auto-captured from `?ref=` link or entered manually in Cart).
- **Referrer's reward:** **15% refund cashback** of their subscription purchase amount per successful paid referral — **capped at 3 users (up to 45% back)**.
- **Anti-abuse enforcement (backend):** blocks self-referrals, enforces the 3-user cap, prevents a friend from redeeming referral codes twice, only credits after payment is verified (`paid` / `paid_sandbox` / `paid_free_coupon`), and logs payouts in `referrals` for Finance Manager / Super Admin processing via `/admin-console` → **Referral Payouts**.

## Seeded Accounts
- **Super Admin:** Configured by `DEFAULT_ADMIN_EMAIL` / `DEFAULT_ADMIN_PASSWORD` in `backend/.env` (default in `.env.example`: `admin@praviztechnologies.in` / `ChangeMe@2026` — **change before deploying**).
- **Staff (Dev Seed):** `mentor@praviztechnologies.in`, `editor@praviztechnologies.in`, `finance@praviztechnologies.in` (password: `Staff@2026`)
- **Demo Student:** `aarav@campus.demo` / `Student@2026`

## Razorpay Live/Test Payment Setup
1. Open the Razorpay Dashboard → **Account & Settings → API Keys** and generate a Test or Live key pair.
2. Add these variables to `backend/.env` and restart FastAPI:
   ```env
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=your_secret_key
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret
   ```
3. Configure a Webhook in Razorpay pointing to:
   - `https://<your-domain>/api/orders/razorpay/webhook`
   - Events: `payment.captured`, `order.paid`, `payment.failed`
   - Secret: same value as `RAZORPAY_WEBHOOK_SECRET`.
4. **Security behavior:**
   - Leaving Razorpay keys blank keeps **Sandbox Dev Mode** active for local testing.
   - Once keys are set (or `APP_ENV=production`), direct sandbox checkout (`/api/orders/checkout`) is automatically disabled (`403 Forbidden`), requiring real HMAC-SHA256 verification.
   - ₹0 coupon orders (e.g. `FREEWEB` on the Sunday webinar) auto-unlock cleanly without hitting Razorpay.
   - Both `/api/orders/razorpay/verify` and `/api/orders/razorpay/webhook` use constant-time `hmac.compare_digest` and idempotent course unlocking.

## Key Fixes Applied Over Legacy Prototype
1. **Real Auth & RBAC:** Replaced plaintext `2026` PIN with bcrypt-hashed passwords, JWT Bearer auth, and `require_admin` guards on course/coupon/CMS mutations and doubt moderation.
2. **Server-Side Pricing & Checkout:** Cart totals, coupons (including XP30 gating), GST breakdown, and course unlocking are computed strictly in FastAPI — never trusted from the client.
3. **Unified Schema:** Fixed order field mismatches (`order_id`, `student_name`, `student_email`, `total_amount`) across API, DB, and UI.
4. **Deduplicated Career Tools:** Removed overlapping duplicate JS implementations for SQL Arena, Scam Shield, and Roadmaps — each now runs against a clean React view + FastAPI endpoint.
5. **Safe React Rendering:** Replaced raw `innerHTML` injection paths with standard JSX rendering.
6. **Clean Modern Dependencies:** Uses `bcrypt` directly and `PyJWT` (no deprecated `python-jose` or `passlib` mismatch).
