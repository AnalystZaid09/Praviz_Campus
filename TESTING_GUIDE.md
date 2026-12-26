# Praviz Technologies Campus — Step-by-Step Testing Guide

**Live Frontend:** `https://praviz-campus-web.onrender.com`  
**Live Backend API:** `https://praviz-campus.onrender.com`  
**Admin Console (RBAC):** `https://praviz-campus-web.onrender.com/admin-console/login`  
**Founders:** Pranjal Joshi & Syed Zaid Ali

---

## Test Credentials

| Role | Portal | Email | Password |
| :--- | :--- | :--- | :--- |
| Fresh Free Student | Main Site (`/`) | *(register any new email)* | *(your choice)* |
| Subscribed Student | Main Site (`/`) | `aarav@campus.demo` | `Student@2026` |
| Super Admin (All 13 Tabs) | `/admin-console/login` | `admin@praviztechnologies.in` | *(Render `DEFAULT_ADMIN_PASSWORD`)* |
| Mentor | `/admin-console/login` | `mentor@praviztechnologies.in` | `Staff@2026` |
| Content Editor | `/admin-console/login` | `editor@praviztechnologies.in` | `Staff@2026` |
| Finance Manager | `/admin-console/login` | `finance@praviztechnologies.in` | `Staff@2026` |

> **Tip:** Open an **Incognito Window** when testing a second student or friend referral so logins don't overwrite each other.

---

## Phase 1 — Backend & Database Health
1. Open `https://praviz-campus.onrender.com/api/health`.
   - [ ] Returns `"status": "ok"` and `"database": "praviz_campus"`.
   - [ ] Shows counts for `users`, `courses`, `coupons`, `orders`, `referrals`, `live_classes`, `doubts`, `events`, `portfolio`, `resources`, `challenges`, `testimonials`.
2. Open `https://praviz-campus.onrender.com/docs`.
   - [ ] Swagger UI loads cleanly with all API groups visible.

---

## Phase 2 — Public Website (`/`) & Guest Security
1. Open `https://praviz-campus-web.onrender.com/` (logged out).
   - [ ] Top announcement bar appears.
   - [ ] Navbar shows **only**: `Home`, `About Company`, `Sign In`, `Join Campus` (no Admin link).
   - [ ] Real PVZ logo and hero artwork render cleanly.
   - [ ] Green floating **WhatsApp Us** button appears at bottom-left.
2. Click **Find My Track (60s Quiz)** in the hero.
   - [ ] Answer all 4 questions → shows personalized course recommendation, match %, and module path.
3. Click **Free Preview** on any course card (e.g., *Python*, *Data Science*, *GenAI & Agentic AI*).
   - [ ] Modal opens showing **Lesson 01** and **module titles** (locked icon on paid modules).
   - [ ] CTA says **Register Free to Enroll**.
4. Scroll to **Upcoming Live Events** and **Student Stories (Testimonials)**.
   - [ ] Both sections load live from MongoDB Atlas.
5. Open `/about` and refresh the page (`F5`).
   - [ ] No 404 error; Founders (**Pranjal Joshi & Syed Zaid Ali**) and portfolio case studies load.
6. Try visiting `/campus/resources` or `/campus/classes` directly while logged out.
   - [ ] Blocked with **Sign In to Enter Praviz Campus** prompt (no free or paid content leaks).

---

## Phase 3 — Free Student Registration & Campus Access
1. Click **Join Campus** → register a fresh student email (e.g., `test1@example.com`).
   - [ ] Automatically redirects to **`/campus`**.
   - [ ] Navbar switches to: `Campus Home`, `Live Classes`, `Free Resources`, `Career Tools`, `Courses & Plans`, `My Portal`.
   - [ ] *(If `RESEND_API_KEY` is configured)* Welcome email arrives.
2. Check **Weekly Coding & AI Mini-Challenges** on `/campus`.
   - [ ] Submit a solution containing the required keywords (e.g. for Python: `def`, `sorted`, `return`) → badge turns **Completed** and **`+50 XP`** is added in the top bar.
3. Open **`/campus/resources`**.
   - [ ] Cheat Sheets copy works & grants `+15 XP` (first time).
   - [ ] Roadmaps step toggle persists across page refresh (`F5`) & grants `+20 XP`.
   - [ ] Project Blueprints, Brochures (PDF), and FAQs tabs load cleanly.
4. Open **`/campus/tools`** and test key tools:
   - [ ] **ATS Resume Checker:** Paste resume text → shows match score & missing keywords (`+30 XP`).
   - [ ] **SQL Arena:** Solve challenge #2 (`SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1;`) → passes (`+35 XP`).
   - [ ] **Scam Shield:** Click **Load Scam Demo** → flags red flags & scores `< 50`.
   - [ ] **STAR Lab:** Submit a story with metrics & action verbs → scores & saves in MongoDB.
   - [ ] **Offer Comparator:** Click **Compare** → shows savings-adjusted table & winner verdict.
   - [ ] **LinkedIn SEO:** Analyze headline/about → shows score & copyable headline template.
   - [ ] **Job Tracker (Kanban):** Add a job → move stage right (`Applied → OA → Interview`) → refresh (`F5`) → persists in MongoDB.
   - [ ] **Pomodoro & Streak:** Click **Log 25m** → 28-day heatmap cell lights up & streak updates.
   - [ ] **Interview MCQs**, **Flashcards**, and **CTC X-Ray** all work interactively.

---

## Phase 4 — Paid Course & Live Class Link Gating
*(Using the fresh free student account from Phase 3)*
1. Open **`/campus/classes`**.
   - [ ] Free Google Meet orientation class shows **Join Google Meet**, **Add Calendar**, and **WA Remind** buttons.
   - [ ] Paid Zoom/Meet classes show **Enroll to Unlock Link** (no link or passcode exposed).
   - [ ] **Live Class Attendance % bar** displays at the top.
2. Click **Add Calendar** on the free class.
   - [ ] Opens Google Calendar pre-filled with title, IST date/time, and mentor name.
3. Manually visit `/campus/courses/ml-dl-nlp-cv-deep-dive`.
   - [ ] Shows **Course Locked** paywall card with price & **Enroll to Unlock**.
4. Sign out and sign in as **`aarav@campus.demo` / `Student@2026`** (Pro Pass owner).
   - [ ] Open `/campus/courses/data-analytics-mastery` → **Course Player unlocks** with modules & lessons!
   - [ ] Mark a lesson completed → refresh (`F5`) → completion stays checked.
   - [ ] Open `/campus/classes` → paid SQL Zoom class now shows **passcode** and **Join Zoom**.
   - [ ] Open `/campus/store` → included courses show **Open Course Player** (and **Free Preview** modal also shows **Open Course Player**).

---

## Phase 5 — Cart, Coupons & Razorpay Checkout
1. As a logged-in student, open **`/campus/store`**.
2. Add a course you don't own (e.g., *Generative AI & Agentic AI*) to Cart.
3. Apply coupon **`PRAVIZ20`** inside Cart Drawer.
   - [ ] Instant **20% OFF** discount calculated server-side.
4. Click **Complete Order**:
   - **If Razorpay keys are configured:** Razorpay Checkout modal opens (use Razorpay test card/UPI in Test Mode) → verifies HMAC signature → unlocks course & creates `paid` order in **My Portal → Orders & Invoices**.
   - **If `APP_ENV=development` (no Razorpay keys):** Sandbox order completes cleanly & unlocks course.
   - **If `APP_ENV=production` without Razorpay keys:** Sandbox checkout is intentionally blocked (`403`) for security.
5. Check **`/campus/portal` → Orders & Invoices**.
   - [ ] Order ID, GST amount, coupon code, status badge, and Payment ID appear.

---

## Phase 6 — 3-User × 15% Referral Discount & Cashback Cap
*(Run in Sandbox Dev Mode locally or with Razorpay Test Mode)*
1. Log in as a **subscribed student** (e.g., `aarav@campus.demo` who owns `pro-placement-pass`).
2. Open **`/campus/portal` → Refer & Earn (15%)**.
   - [ ] Shows personal **`PVZ-REF-XXXXXX`** code, **Slots Used (`X / 3`)**, and green **Share on WhatsApp** button.
3. Copy the **Shareable Link** (`/?ref=PVZ-REF-XXXXXX`).
4. Try applying **your own** referral code in your own Cart →
   - [ ] Rejected (`"You cannot apply your own referral code."`).
5. Open the link in **Incognito Window**, register **Friend 1**, add an unowned course to Cart →
   - [ ] Referral code auto-fills in Cart and gives **15% OFF**.
   - [ ] Complete payment → back in Referrer's **Refer & Earn**, `Slot 1` turns **Earned** with **15% pending refund**.
6. Repeat for **Friend 2** and **Friend 3** → `Slots Used` hits **`3 / 3`**.
7. Try applying the same code with **Friend 4** →
   - [ ] Rejected (`"This referral code has reached its 3-user limit."`).
8. Try applying a referral code on a **second order** by **Friend 1** →
   - [ ] Rejected (`"You have already redeemed a referral discount on a previous order."`).

---

## Phase 7 — Separate Admin Console (`/admin-console`) & RBAC
1. Open **`https://praviz-campus-web.onrender.com/admin-console/login`**.
2. Try logging in with a **student account** (`aarav@campus.demo` / `Student@2026`).
   - [ ] **Blocked** (*"This portal is restricted to staff & admin roles."*).
3. Log in as **Mentor** (`mentor@praviztechnologies.in` / `Staff@2026`).
   - [ ] Sidebar shows **only**: `Analytics`, `Online Classes`, `Doubts Moderation` (no Courses, Coupons, Orders, or Users/RBAC).
   - [ ] Under **Online Classes**: schedule a test Google Meet class, add a sample Recording URL, click **Go Live Now**, **Mark Completed**, then **Delete** it.
   - [ ] Click **Email Reminder** → confirms sent (if `RESEND_API_KEY` set) or shows clean config notice.
4. Log in as **Finance Manager** (`finance@praviztechnologies.in` / `Staff@2026`).
   - [ ] Sidebar shows **only**: `Analytics`, `Coupons`, `Referral Payouts`, `Orders`.
   - [ ] Under **Referral Payouts**: enter a test UTR/Refund ID and click **Mark Refunded** → verify student's **Refer & Earn** tab updates to **refunded**.
5. Log in as **Content Editor** (`editor@praviztechnologies.in` / `Staff@2026`).
   - [ ] Sidebar shows **only**: `Online Classes`, `Courses`, `Events`, `Portfolio`, `Testimonials`, `Media Vault`, `CMS Branding`.
   - [ ] Under **Courses**: click **Edit** on any course → edit price/module/lesson → **Save** → confirm change appears on `/` and `/campus/store`.
   - [ ] Under **Media Vault**: upload a small PDF brochure (`Category: Brochure`) → verify it appears in `/campus/resources` → **Brochures (PDF)** and downloads cleanly.
   - [ ] Under **CMS Branding**: update **WhatsApp Number** (`9198XXXXXXXX`) and **Announcement** → confirm live on `/`.
6. Log in as **Super Admin** (`admin@praviztechnologies.in` / Render `DEFAULT_ADMIN_PASSWORD`).
   - [ ] Sees **all 13 tabs** including **Users & RBAC**.
   - [ ] Under **Users & RBAC**: view permission matrix and test changing a test user's role.

---

## Phase 8 — SEO, Mobile & Refresh Checks
1. **Google Rich Results Test:** `https://search.google.com/test/rich-results` → test `https://praviz-campus-web.onrender.com/`.
   - [ ] Shows **7 valid `Course` items** + **1 valid `FAQPage` item**.
2. **Robots & Sitemap:**
   - [ ] `https://praviz-campus-web.onrender.com/robots.txt` loads cleanly.
   - [ ] `https://praviz-campus-web.onrender.com/sitemap.xml` loads cleanly.
3. **Browser Tab Titles:** Check title changes on `/`, `/about`, `/campus/classes`, `/admin-console/login`.
4. **Mobile View:** Resize browser (or open on phone) → test hamburger menu, Course cards, Live Classes, Cart Drawer, and WhatsApp button.

---

## Automated Backend Regression Test (51 Checks)
Run locally against a dev/sandbox backend (with Razorpay keys blank):

```powershell
cd e:\praviz_campus\backend
.\.venv\Scripts\python.exe tests\smoke_test_e2e.py
```
Expected result: **`=== Summary: 51 passed, 0 failed, 0 skipped ===`**

*(After testing, remember to delete `@praviztest.com` dummy users/orders from MongoDB Atlas, replace the 3 sample Zoom/Meet class links, and rotate all default passwords before onboarding real students.)*
