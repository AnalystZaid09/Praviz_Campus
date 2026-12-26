# Praviz Technologies Campus — Production Deployment Bundle
**Founders:** Pranjal Joshi & Syed Zaid Ali  
**Release Date:** 2026-12-26  
**Brand Palette:** Navy `#071A36` · Cyan `#00B4D8` · Amber `#F59E0B`

## What's Included
- `index.html` & `praviz_technologies.html` — Standalone, zero-dependency, base64-inlined Campus Web App (all career tools, paid suites, Student Panel, 2-way Admin CMS, Cart/Coupon/Razorpay flow, Snapshot v3 with 48 keys).
- `praviz_admin.html` — Standalone Master Admin CMS & Cloud DB Console (`noindex, nofollow`).
- `praviz_campus_server.py` — Optional Python SQLite REST backend server (`py_compile` verified).
- `praviz_campus.db` — Production SQLite database (`integrity_check: ok`).
- `assets/` — Original high-res brand images (`praviz_logo.png`, `hero_optimized.jpg`).
- Deployment configs: `vercel.json`, `netlify.toml`, `_redirects`, `.nojekyll`, `robots.txt`, `sitemap.xml`.
- `FINAL_QA_REPORT.md` — Complete automated QA audit & verification results.

## Quick Deploy Options
1. **Vercel / Netlify / Cloudflare Pages (Instant Static):**
   - Upload this folder or push to GitHub. No build command needed (publish directory = `.`).
2. **GitHub Pages:**
   - Push to a repo's `main` branch. `.nojekyll` is already included.
3. **Full-Stack Local / VPS Server (with SQLite Backend):**
   ```bash
   python3 praviz_campus_server.py
   ```
   Opens the Campus backend API + SQLite persistence layer cleanly.
