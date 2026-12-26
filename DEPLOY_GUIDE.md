# Praviz Technologies Campus — Production Hosting Guide

Recommended free/starter stack:
- **Database:** MongoDB Atlas *(already live)*
- **Backend (FastAPI):** Render (`render.yaml`)
- **Frontend (React + Vite):** Vercel (`frontend/vercel.json`)

---

## Step 1 — Push Latest Changes to GitHub
```powershell
cd e:\praviz_campus
git add render.yaml frontend/vercel.json frontend/src/api/client.js frontend/src/components/admin/MediaVaultAdminTab.jsx frontend/src/pages/ResourcesPage.jsx DEPLOY_GUIDE.md
git commit -m "Add Render and Vercel deployment configs and production media URLs"
git push
```

---

## Step 2 — Prepare MongoDB Atlas for Cloud Hosting
1. Go to **MongoDB Atlas → Security → Network Access**.
2. Click **Add IP Address** → **Allow Access from Anywhere (`0.0.0.0/0`)** so Render's dynamic IPs can connect.
3. Go to **Database Access** and rotate your database password (never reuse a password shared in chat).

---

## Step 3 — Deploy FastAPI Backend on Render
1. Open https://dashboard.render.com → **New + → Blueprint** (or **Web Service**).
2. Connect your GitHub repo: **`AnalystZaid09/Praviz_Campus`**.
3. If using **Web Service** manually:
   - **Root Directory:** `backend`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path:** `/api/health`
4. Set these **Environment Variables**:
   - `APP_ENV` = `production`
   - `MONGODB_URI` = your Atlas `mongodb+srv://...` URI
   - `MONGODB_DB_NAME` = `praviz_campus`
   - `JWT_SECRET` = strong random 32+ char string (Render auto-generates if using `render.yaml`)
   - `CORS_ORIGINS` = `https://<your-vercel-domain>.vercel.app` *(update right after Step 4)*
   - `DEFAULT_ADMIN_NAME` = `Pranjal Joshi`
   - `DEFAULT_ADMIN_EMAIL` = `admin@praviztechnologies.in`
   - `DEFAULT_ADMIN_PASSWORD` = strong unique password
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET` = your live/test keys from Razorpay
5. Click **Deploy** and copy your live backend URL:
   `https://praviz-campus-api.onrender.com`
6. Verify: open `https://<your-render-url>/api/health` → should return `{"status": "ok", ...}`.

> **Note:** When `APP_ENV=production`, direct sandbox checkout (`/api/orders/checkout`) is automatically disabled for security — set your Razorpay keys to accept live/test payments.

---

## Step 4 — Deploy React Frontend on Vercel
1. Open https://vercel.com/new and import **`AnalystZaid09/Praviz_Campus`**.
2. Configure:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `frontend`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add **Environment Variable**:
   - `VITE_API_URL` = `https://<your-render-url>` *(no trailing slash)*
4. Click **Deploy** and copy your live frontend URL (e.g. `https://praviz-campus.vercel.app`).

---

## Step 5 — Connect CORS & Razorpay Webhook
1. Go back to **Render → Environment** and set:
   ```env
   CORS_ORIGINS=https://<your-vercel-domain>.vercel.app
   ```
   *(If using a custom domain like `https://praviztechnologies.in`, comma-separate both: `https://praviztechnologies.in,https://www.praviztechnologies.in`.)*
   Click **Save Changes** to redeploy.
2. In **Razorpay Dashboard → Settings → Webhooks**, add:
   - **Webhook URL:** `https://<your-render-url>/api/orders/razorpay/webhook`
   - **Active Events:** `payment.captured`, `order.paid`, `payment.failed`
   - **Secret:** exact same value as `RAZORPAY_WEBHOOK_SECRET` on Render.

---

## Step 6 — Post-Deploy Smoke Check
1. Open `https://<your-vercel-domain>/` → Public landing page loads with your company details.
2. Open `https://<your-vercel-domain>/campus` on refresh → No 404 (handled by `frontend/vercel.json` rewrite).
3. Sign in at `https://<your-vercel-domain>/admin-console/login` → Replace the 3 placeholder Zoom/Google Meet class links under **Online Classes** and upload your brochure PDFs under **Media Vault**.
4. *(Reminder)* Keep `DEFAULT_ADMIN_PASSWORD` and your Atlas password rotated and never commit `.env` files.
