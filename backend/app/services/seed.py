import logging
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import settings
from app.core.security import hash_password, now_iso

logger = logging.getLogger("praviz.seed")

SEED_COURSES = [
    {
        "id": "pro-placement-pass",
        "title": "Praviz Pro Placement Pass (All-Access Career Bundle)",
        "category": "bundle",
        "badge": "MOST POPULAR",
        "price": 1499,
        "mrp": 3996,
        "level": "All Levels • Job-Ready",
        "duration": "Lifetime Access + Verified Cert",
        "desc": "Includes full Data Analytics Mastery, 4 capstone GitHub kits, Sunday Live Q&A replay vault, Resume Audit Templates, and verifiable LinkedIn certificate.",
        "lesson01": "Inside the Pro Pass: Your 90-Day Placement Execution Playbook",
        "syllabus": [
            "Excel + SQL + Power BI + Python Complete Track",
            "4 Portfolio Capstone Projects with Datasets",
            "ATS Resume Template Pack & LinkedIn Kit",
            "Verifiable PVZ-CERT-2026 Certificate",
        ],
        "active": True,
    },
    {
        "id": "career-accelerator",
        "title": "1-on-1 Career Accelerator (Mentorship + 3 Mock Interviews)",
        "category": "bundle",
        "badge": "COHORT VIP",
        "price": 4999,
        "mrp": 9999,
        "level": "Final Year & Switchers",
        "duration": "8 Weeks Live Mentorship",
        "desc": "Everything in the Pro Pass plus 3 live 1-on-1 mock interviews, personalized resume & LinkedIn rewrite, and guided referral outreach support.",
        "lesson01": "Onboarding Call: Custom Skill-Gap Audit & 8-Week Placement Calendar",
        "syllabus": [
            "Full Pro Placement Pass Included",
            "3 Live 1-on-1 Technical & HR Mock Interviews",
            "Line-by-Line Resume & LinkedIn Makeover",
            "Off-Campus Referral Outreach War Room",
        ],
        "active": True,
    },
    {
        "id": "data-analytics-mastery",
        "title": "Data Analytics Mastery (Excel + SQL + Power BI + Python)",
        "category": "course",
        "badge": "BESTSELLER",
        "price": 1499,
        "mrp": 2999,
        "level": "Beginner to Job-Ready",
        "duration": "12 Weeks · 65+ Lessons",
        "desc": "Complete job-ready track covering Advanced Excel, SQL queries, Power BI DAX dashboards, and Python Pandas with 4 capstone projects.",
        "lesson01": "How Real Companies Use Data: Building Your First Sales KPI Dashboard in 25 Minutes",
        "syllabus": [
            "Advanced Excel: XLOOKUP, Pivot Tables & Automation",
            "SQL Mastery: Joins, Window Functions & Case Studies",
            "Power BI: Data Modeling, DAX & Executive Dashboards",
            "Python Pandas + 4 Recruiter-Ready Capstone Projects",
        ],
        "active": True,
    },
    {
        "id": "python-genai-bootcamp",
        "title": "Python & Generative AI Bootcamp for Students",
        "category": "course",
        "badge": "TRENDING",
        "price": 1999,
        "mrp": 3999,
        "level": "Beginner Friendly",
        "duration": "10 Weeks · 50+ Lessons",
        "desc": "Learn Python programming from scratch, build real AI workflows, prompt engineering apps, and automate daily tasks with modern LLMs.",
        "lesson01": "Python in 30 Minutes + Building Your First AI Study Assistant Script",
        "syllabus": [
            "Core Python, OOP & API Integration",
            "Data Handling with Pandas & JSON",
            "Generative AI Prompting & Automation Workflows",
            "Deploy 3 Live AI Mini-Apps to Your Portfolio",
        ],
        "active": True,
    },
    {
        "id": "placement-mega-bundle",
        "title": "Complete Placement Mega-Bundle (All 4 Courses + 100+ Templates)",
        "category": "bundle",
        "badge": "MAX VALUE",
        "price": 3499,
        "mrp": 7999,
        "level": "All Levels",
        "duration": "Lifetime Access + 1:1 Review",
        "desc": "Unlock every Praviz course, 15 ATS resume templates, SQL/Python interview banks, and a 1-on-1 portfolio & resume review session.",
        "lesson01": "90-Day Placement Blueprint: How to Stand Out as a Fresher Without Prior Experience",
        "syllabus": [
            "Full Access: Data Analytics, Python & GenAI, SQL & Excel",
            "15 ATS-Approved Fresher & Experienced Resume Templates",
            "Cold Email & LinkedIn Outreach Scripts",
            "1:1 Mentor Portfolio & Mock Interview Review",
        ],
        "active": True,
    },
    {
        "id": "excel-dashboards",
        "title": "Excel Basic to Advanced + 25 Business Dashboards",
        "category": "course",
        "badge": "STARTER PICK",
        "price": 499,
        "mrp": 999,
        "level": "Beginner",
        "duration": "4 Weeks · 30 Lessons",
        "desc": "Master formulas, dynamic arrays, Power Query, Pivot Charts, and download 25 ready-to-customize corporate dashboards.",
        "lesson01": "Cleaning Messy Real-World Sales Data in 10 Minutes with Power Query",
        "syllabus": [
            "XLOOKUP, INDEX-MATCH, SUMIFS & Nested Logic",
            "Power Query & Automated Data Cleaning",
            "Interactive Pivot Dashboards & Slicers",
            "25 Downloadable Finance, HR & Sales Templates",
        ],
        "active": True,
    },
    {
        "id": "sql-interview-pack",
        "title": "SQL & Database Engineering Interview Pack",
        "category": "course",
        "badge": "INTERVIEW FOCUS",
        "price": 599,
        "mrp": 1299,
        "level": "Beginner to Intermediate",
        "duration": "5 Weeks · 120 Solved Queries",
        "desc": "Crack technical SQL rounds with 120 real company interview questions, CTEs, window functions, and schema design drills.",
        "lesson01": "The 5 SQL Patterns Asked in 80% of Data & Software Interviews",
        "syllabus": [
            "Joins, Subqueries & Aggregations",
            "Window Functions: RANK, DENSE_RANK, LEAD & LAG",
            "Query Optimization & Indexing Basics",
            "120 Solved Real-World Interview Problems",
        ],
        "active": True,
    },
    {
        "id": "webinar-sunday",
        "title": "Sunday Live Career, Resume & AI Masterclass (11 AM IST)",
        "category": "webinar",
        "badge": "EVERY SUNDAY",
        "price": 99,
        "mrp": 299,
        "level": "Open to All Students",
        "duration": "2 Hours Live + Recording",
        "desc": "High-impact live session every Sunday at 11 AM IST covering ATS resumes, portfolio strategy, and live Q&A. Fee adjustable on courses!",
        "lesson01": "Live Workshop Agenda: ATS Secrets, Portfolio Teardown & 30-Day Job Plan",
        "syllabus": [
            "Live ATS Resume Teardown & Fixes",
            "How to Get Interview Calls via LinkedIn & Cold Emails",
            "AI Tools Every Student Should Use Daily",
            "Lifetime Access to Session Recording + Notes",
        ],
        "active": True,
    },
    {
        "id": "ats-portfolio-kit",
        "title": "ATS-Ready Resume + Portfolio Kit (15 Templates + Outreach Pack)",
        "category": "kit",
        "badge": "DIGITAL KIT",
        "price": 299,
        "mrp": 599,
        "level": "Instant Download",
        "duration": "Digital Download Pack",
        "desc": "15 recruiter-tested DOCX/PDF resume templates, GitHub README templates, LinkedIn bio formulas, and 25 HR cold-email scripts.",
        "lesson01": "Inside the Kit: Previewing the Top 3 Fresher & Analyst Resume Layouts",
        "syllabus": [
            "15 ATS-Safe DOCX & Google Docs Templates",
            "GitHub Portfolio README Structure",
            "25 Proven Recruiter Outreach Messages",
            "HR Salary Negotiation Cheat Sheet",
        ],
        "active": True,
    },
]

SEED_COUPONS = [
    {"code": "PRAVIZ20", "type": "percent", "value": 20, "min_order": 0, "min_items": 0, "label": "20% OFF Launch Offer", "active": True},
    {"code": "STUDENT50", "type": "flat", "value": 250, "min_order": 999, "min_items": 0, "label": "₹250 OFF Orders ₹999+", "active": True},
    {"code": "FIRST100", "type": "flat", "value": 100, "min_order": 299, "min_items": 0, "label": "₹100 OFF Orders ₹299+", "active": True},
    {"code": "FREEWEB", "type": "webinar", "value": 99, "min_order": 0, "min_items": 0, "label": "Free ₹99 Sunday Webinar", "active": True},
    {"code": "XP30", "type": "percent", "value": 30, "min_order": 0, "min_items": 0, "label": "30% OFF VIP Student XP Reward", "active": True},
]

SEED_DOUBTS = [
    {
        "id": "dbt-101",
        "author": "Rohan Verma",
        "college": "LNCT Bhopal",
        "track": "Placement",
        "title": "Off-campus SDE-1 cold emails: attach resume PDF or Notion portfolio link?",
        "body": "Applying to 2026 startup roles from a Tier-3 college. Recruiters rarely open raw Drive links—what actually gets replies?",
        "upvotes": 34,
        "bounty_xp": 25,
        "mentor_reply": "Lead with a 2-line proof-of-work metric + 1 live deployed URL + GitHub repo, and attach a crisp 1-page ATS PDF (<150 KB). Never send Google Drive links with request-access friction.",
        "mentor_name": "Pranjal Joshi",
        "solved": True,
        "pinned": True,
    },
    {
        "id": "dbt-102",
        "author": "Ananya Tiwari",
        "college": "RGPV Bhopal",
        "track": "DSA",
        "title": "Best 2-week DSA pattern order before campus OA tests?",
        "body": "Only 14 days left before mass + product OAs. Should I grind DP first or lock down Sliding Window, Graphs & Binary Search?",
        "upvotes": 27,
        "bounty_xp": 25,
        "mentor_reply": "80% of campus OAs hit Arrays/Two-Pointers, Sliding Window, Binary Search on Answer, Trees/BFS, and 1D DP. Master 45 high-frequency patterns before touching hard 2D DP.",
        "mentor_name": "Syed Zaid Ali",
        "solved": True,
        "pinned": True,
    },
    {
        "id": "dbt-103",
        "author": "Kabir Meena",
        "college": "TIT Bhopal",
        "track": "Web Dev",
        "title": "How to make a full-stack project stand out to hiring managers?",
        "body": "Everyone has an e-commerce clone or Netflix clone. What architecture feature makes interviewers pause and ask deep questions?",
        "upvotes": 19,
        "bounty_xp": 25,
        "mentor_reply": "",
        "mentor_name": "",
        "solved": False,
        "pinned": False,
    },
    {
        "id": "dbt-104",
        "author": "Sneha Patel",
        "college": "SGSITS Indore",
        "track": "College Exams",
        "title": "Balancing 7th-sem minor project viva with off-campus interview prep?",
        "body": "Viva dates clashed with two technical rounds this week. Any quick framework to convert my portfolio app into the college project report?",
        "upvotes": 15,
        "bounty_xp": 25,
        "mentor_reply": "",
        "mentor_name": "",
        "solved": False,
        "pinned": False,
    },
]

SEED_EVENTS = [
    {
        "id": "sunday-live-masterclass",
        "title": "Sunday Live Career, Resume & AI Masterclass",
        "date": "Every Sunday · 11:00 AM IST",
        "mode": "Live Online",
        "fee": 99,
        "description": "ATS resume teardown, LinkedIn cold outreach templates, and live Q&A with founders Pranjal Joshi & Syed Zaid Ali.",
        "register_url": "/store",
    },
    {
        "id": "sql-sprint-weekend",
        "title": "Weekend SQL & Power BI Placement Sprint",
        "date": "Upcoming Saturday · 6:00 PM IST",
        "mode": "Live Workshop",
        "fee": 0,
        "description": "Solve 10 real campus placement SQL window-function questions live and build a KPI dashboard starter.",
        "register_url": "/tools",
    },
]

SEED_PORTFOLIO = [
    {
        "id": "erp-inventory-analytics",
        "title": "Inventory & ERP Stockout Predictor",
        "category": "Analytics",
        "client": "Praviz Technologies Lab",
        "summary": "Tracks reorder points, dead-stock value, and lead-time variance across retail warehouses using Python & SQL.",
        "impact": "22% reduction in simulated stockouts",
    },
    {
        "id": "campus-ats-matcher",
        "title": "ATS Resume Keyword Matcher & Readiness Engine",
        "category": "Web & AI",
        "client": "Praviz Campus Platform",
        "summary": "Instant client/server keyword scoring across 4 core hiring tracks with actionable skill-gap recommendations.",
        "impact": "Used by 1,200+ freshers",
    },
]

SEED_RESOURCES = {
    "cheatsheets": {
        "SQL": [
            {"title": "Top N per Group (Window Function)", "desc": "Find the top 3 highest-paid employees in each department.", "code": "WITH ranked AS (\n  SELECT name, dept, salary,\n         DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk\n  FROM employees\n)\nSELECT * FROM ranked WHERE rnk <= 3;"},
            {"title": "Month-over-Month Revenue Growth", "desc": "Compare current month revenue with the previous month using LAG().", "code": "SELECT month, revenue,\n       LAG(revenue) OVER (ORDER BY month) AS prev_rev,\n       ROUND((revenue - LAG(revenue) OVER (ORDER BY month)) * 100.0 /\n             NULLIF(LAG(revenue) OVER (ORDER BY month), 0), 2) AS mom_pct\nFROM monthly_sales;"},
            {"title": "Find & Remove Duplicate Rows", "desc": "Identify duplicate email records before cleaning a table.", "code": "SELECT email, COUNT(*) AS cnt\nFROM users\nGROUP BY email\nHAVING COUNT(*) > 1;"},
            {"title": "Conditional Aggregation (Pivot in SQL)", "desc": "Summarize order statuses into separate columns cleanly.", "code": "SELECT region,\n       COUNT(CASE WHEN status = 'Delivered' THEN 1 END) AS delivered,\n       COUNT(CASE WHEN status = 'Returned' THEN 1 END) AS returned\nFROM orders\nGROUP BY region;"},
        ],
        "Python": [
            {"title": "Clean Missing Values & Duplicates (Pandas)", "desc": "Essential first step in any data analysis notebook.", "code": "import pandas as pd\ndf = pd.read_csv('sales.csv')\ndf = df.drop_duplicates()\ndf['revenue'] = df['revenue'].fillna(df['revenue'].median())\ndf['date'] = pd.to_datetime(df['date'])"},
            {"title": "GroupBy Multi-Metric Summary", "desc": "Aggregate revenue, order count, and average order value.", "code": "summary = df.groupby('category').agg(\n    total_rev=('revenue', 'sum'),\n    orders=('order_id', 'nunique'),\n    avg_order=('revenue', 'mean')\n).sort_values('total_rev', ascending=False)"},
            {"title": "Fast List Comprehension & Filtering", "desc": "Clean Pythonic transformation for interviews.", "code": "top_students = [s['name'] for s in students if s['score'] >= 85]\nscore_map = {s['name']: s['score'] for s in students}"},
            {"title": "Call a REST API Safely", "desc": "Fetch JSON data with error handling and timeout.", "code": "import requests\nresp = requests.get('https://api.example.com/data', timeout=10)\nresp.raise_for_status()\ndata = resp.json()"},
        ],
        "PowerBI": [
            {"title": "Year-to-Date (YTD) Sales DAX", "desc": "Cumulative sales from start of fiscal/calendar year.", "code": "Sales YTD = TOTALYTD([Total Sales], 'Calendar'[Date])"},
            {"title": "YoY Growth Percentage", "desc": "Safe division preventing divide-by-zero errors.", "code": "YoY Growth % =\nVAR PrevYear = CALCULATE([Total Sales], SAMEPERIODLASTYEAR('Calendar'[Date]))\nRETURN DIVIDE([Total Sales] - PrevYear, PrevYear, 0)"},
            {"title": "% of Grand Total (Ignore Filters)", "desc": "Show each category contribution to total revenue.", "code": "% of Total = DIVIDE([Total Sales], CALCULATE([Total Sales], ALL('Products'[Category])), 0)"},
            {"title": "Dynamic New vs Returning Customers", "desc": "Count distinct active customers in the selected period.", "code": "Active Customers = DISTINCTCOUNT('Sales'[CustomerID])"},
        ],
        "Excel": [
            {"title": "Modern XLOOKUP (Replaces VLOOKUP)", "desc": "Look up values left or right with built-in fallback.", "code": '=XLOOKUP(A2, Products!A:A, Products!C:C, "Not Found")'},
            {"title": "Multi-Condition SUMIFS", "desc": "Sum revenue for a specific region and date threshold.", "code": '=SUMIFS(Sales[Revenue], Sales[Region], "West", Sales[Date], ">=2026-01-01")'},
            {"title": "Dynamic FILTER + SORT", "desc": "Automatically extract top-performing rows without VBA.", "code": '=SORT(FILTER(A2:D100, D2:D100>50000, "No Matches"), 4, -1)'},
            {"title": "Clean Extra Spaces & Proper Case", "desc": "Fix messy customer names imported from CSVs.", "code": "=PROPER(TRIM(CLEAN(A2)))"},
        ],
        "Git": [
            {"title": "Initialize & Push First Portfolio Repo", "desc": "Publish your project cleanly to GitHub.", "code": 'git init\ngit add .\ngit commit -m "Initial commit: Sales KPI Dashboard"\ngit branch -M main\ngit remote add origin https://github.com/username/repo.git\ngit push -u origin main'},
            {"title": "Create Feature Branch & Merge Safely", "desc": "Standard workflow used in real software teams.", "code": 'git checkout -b feat/ats-scorer\ngit add .\ngit commit -m "Add keyword matching logic"\ngit checkout main && git merge feat/ats-scorer'},
        ],
    },
    "roadmaps": {
        "data-analyst": {
            "label": "Data Analyst",
            "baseHours": 120,
            "steps": [
                {"id": "da-1", "phase": "Phase 1", "title": "Excel & Business Metrics", "detail": "Master XLOOKUP, Pivot Tables, Power Query, and build 1 retail KPI dashboard."},
                {"id": "da-2", "phase": "Phase 2", "title": "SQL for Data Analysis", "detail": "Practice Joins, GROUP BY, CTEs, and Window Functions (solve 40+ problems)."},
                {"id": "da-3", "phase": "Phase 3", "title": "Power BI & Storytelling", "detail": "Learn star schema modeling, DAX measures, and publish 2 executive dashboards."},
                {"id": "da-4", "phase": "Phase 4", "title": "Python (Pandas & EDA)", "detail": "Automate data cleaning, exploratory data analysis, and visual charts."},
                {"id": "da-5", "phase": "Phase 5", "title": "Portfolio & ATS Resume", "detail": "Upload 3 projects to GitHub with clean READMEs and score 80+ on ATS Checker."},
                {"id": "da-6", "phase": "Phase 6", "title": "Mock Interviews & Applications", "detail": "Apply to 15 targeted roles/week + practice SQL & HR behavioral rounds."},
            ],
        },
        "ai-ml": {
            "label": "AI & ML Engineer",
            "baseHours": 160,
            "steps": [
                {"id": "ai-1", "phase": "Phase 1", "title": "Python & Math Foundations", "detail": "NumPy, Pandas, probability, linear algebra, and descriptive statistics."},
                {"id": "ai-2", "phase": "Phase 2", "title": "Supervised Machine Learning", "detail": "Regression, Classification, Decision Trees, XGBoost, and cross-validation."},
                {"id": "ai-3", "phase": "Phase 3", "title": "Generative AI & LLM Apps", "detail": "Prompt engineering, RAG pipelines, embeddings, and structured API outputs."},
                {"id": "ai-4", "phase": "Phase 4", "title": "End-to-End Deployment", "detail": "Deploy ML/AI web apps using FastAPI and React with clean GitHub docs."},
                {"id": "ai-5", "phase": "Phase 5", "title": "Case Studies & Mock Rounds", "detail": "Prepare ML system design explanations and project trade-off answers."},
            ],
        },
        "fullstack": {
            "label": "Full-Stack Developer",
            "baseHours": 150,
            "steps": [
                {"id": "fs-1", "phase": "Phase 1", "title": "HTML5, Tailwind CSS & Responsive UI", "detail": "Build 3 mobile-first landing pages and component layouts."},
                {"id": "fs-2", "phase": "Phase 2", "title": "Modern JavaScript (ES6+)", "detail": "DOM manipulation, async/await, Fetch API, and state management."},
                {"id": "fs-3", "phase": "Phase 3", "title": "Frontend Framework (React)", "detail": "Components, hooks, routing, forms, and API consumption."},
                {"id": "fs-4", "phase": "Phase 4", "title": "Backend, Auth & Databases", "detail": "Python FastAPI + MongoDB + JWT authentication and RBAC."},
                {"id": "fs-5", "phase": "Phase 5", "title": "Capstone SaaS Deployment", "detail": "Ship a live full-stack app with payment/webhook integration and tests."},
            ],
        },
        "business-analyst": {
            "label": "Business Analyst",
            "baseHours": 90,
            "steps": [
                {"id": "ba-1", "phase": "Phase 1", "title": "Excel Reporting & MIS", "detail": "Master formulas, conditional formatting, and automated weekly trackers."},
                {"id": "ba-2", "phase": "Phase 2", "title": "SQL Basics & KPI Frameworks", "detail": "Query databases, define funnel conversion, churn, and cohort metrics."},
                {"id": "ba-3", "phase": "Phase 3", "title": "Requirements & BRD/PRD Writing", "detail": "Document user stories, process flowcharts, and stakeholder decks."},
                {"id": "ba-4", "phase": "Phase 4", "title": "BI Dashboards & Case Interviews", "detail": "Build a revenue dashboard and practice guesstimates & root-cause analysis."},
            ],
        },
    },
    "projects": [
        {"title": "E-Commerce Revenue & Retention Dashboard", "level": "Beginner", "stack": ["Power BI", "SQL", "Excel"], "kpis": "AOV, Repeat Purchase Rate, Category Margin, Return %", "outcome": "Showcases business storytelling + star schema modeling recruiters love."},
        {"title": "Inventory & ERP Stockout Predictor", "level": "Intermediate", "stack": ["Python", "SQL", "Pandas"], "kpis": "Reorder Point, Dead-Stock Value, Lead Time Variance", "outcome": "Directly mirrors real SaaS ERP workflows built at Praviz Technologies."},
        {"title": "ATS Resume Keyword Matcher Web Tool", "level": "Intermediate", "stack": ["React", "FastAPI", "NLP Logic"], "kpis": "Match %, Missing Skill Count, Readability Score", "outcome": "Live deployed web tool you can demo during interviews in 30 seconds."},
        {"title": "Hospital / Clinic Appointment Analytics", "level": "Beginner", "stack": ["SQL", "Power BI"], "kpis": "No-Show Rate, Peak Slot Demand, Doctor Utilization", "outcome": "Strong non-retail healthcare domain project that stands out from generic datasets."},
        {"title": "Student Placement & Salary Insights Portal", "level": "Beginner", "stack": ["Python", "Excel", "Charts"], "kpis": "Branch-wise CTC, Skill-to-Package Correlation", "outcome": "Relatable Indian campus dataset with actionable visual insights."},
        {"title": "AI Customer Support Ticket Classifier", "level": "Advanced", "stack": ["Python", "FastAPI", "MongoDB"], "kpis": "Auto-Tag Accuracy, Response Time Reduction", "outcome": "Demonstrates practical Generative AI engineering beyond basic chatbots."},
    ],
    "ats_keywords": {
        "data-analyst": ["sql", "excel", "power bi", "python", "pandas", "dashboard", "kpi", "data cleaning", "dax", "tableau", "statistics", "github", "pivot", "reporting"],
        "python-ai": ["python", "machine learning", "pandas", "numpy", "scikit-learn", "api", "llm", "prompt", "git", "sql", "nlp", "deployment", "automation", "github"],
        "business-analyst": ["excel", "sql", "kpi", "stakeholder", "dashboard", "requirements", "reporting", "power bi", "analytics", "forecasting", "process", "presentation"],
        "web-dev": ["html", "css", "javascript", "react", "tailwind", "api", "git", "responsive", "fastapi", "mongodb", "github", "deployment", "typescript"],
    },
    "mcqs": [
        {"q": "Which SQL clause is used to filter grouped aggregate results (like COUNT(*) > 1)?", "opts": ["WHERE", "HAVING", "ORDER BY", "GROUP BY"], "ans": 1, "exp": "WHERE filters individual rows before grouping; HAVING filters aggregated groups after GROUP BY."},
        {"q": "In Power BI DAX, why is DIVIDE(a, b, 0) preferred over a / b?", "opts": ["It runs faster on text", "It safely handles division by zero without returning Infinity/Error", "It automatically rounds to integers", "It creates a new table"], "ans": 1, "exp": "DIVIDE() catches zero denominators cleanly and returns the alternate result (0) instead of breaking visuals."},
        {"q": "In Python Pandas, which method removes duplicate rows from a DataFrame?", "opts": ["df.unique()", "df.drop_duplicates()", "df.remove_same()", "df.distinct()"], "ans": 1, "exp": "df.drop_duplicates() returns a DataFrame with duplicate rows removed."},
        {"q": "Which Excel function replaces VLOOKUP and allows looking up values to the left?", "opts": ["HLOOKUP", "XLOOKUP", "SUMIF", "CONCAT"], "ans": 1, "exp": "XLOOKUP searches any column and returns from any column (left or right) with built-in not-found handling."},
        {"q": 'In an HR interview, what is the best framework for answering "Tell me about a challenge you solved"?', "opts": ["STAR (Situation, Task, Action, Result)", "SWOT Analysis", "FIFO Method", "CRUD Pattern"], "ans": 0, "exp": "The STAR framework keeps your answer structured, concise, and focused on measurable results."},
    ],
    "flashcards": [
        {"id": "fc-1", "tag": "SQL", "q": "Difference between INNER JOIN and LEFT JOIN?", "a": "INNER JOIN returns only rows with matching keys in both tables. LEFT JOIN returns all rows from the left table plus matching rows from the right (NULL where no match exists)."},
        {"id": "fc-2", "tag": "SQL", "q": "RANK() vs DENSE_RANK() vs ROW_NUMBER()?", "a": "ROW_NUMBER assigns unique sequential numbers (1,2,3,4). RANK leaves gaps after ties (1,2,2,4). DENSE_RANK leaves no gaps after ties (1,2,2,3)."},
        {"id": "fc-3", "tag": "Power BI", "q": "Calculated Column vs Measure in DAX?", "a": "Calculated Columns are computed row-by-row at refresh time and consume RAM. Measures are computed dynamically at query time based on filter context — always prefer Measures for aggregations."},
        {"id": "fc-4", "tag": "Python", "q": "List vs Tuple in Python?", "a": "Lists are mutable (can be modified, use []) while Tuples are immutable (cannot be changed after creation, use (), faster and hashable)."},
        {"id": "fc-5", "tag": "Excel", "q": "When should you use Power Query instead of formulas?", "a": "Use Power Query for repeatable ETL steps (combining CSVs, splitting columns, removing nulls, unpivoting) so you can click Refresh next month instead of redoing work."},
        {"id": "fc-6", "tag": "HR", "q": 'How to answer "Why should we hire you as a fresher?"', "a": "Connect 3 things: (1) Verified technical stack, (2) 2–3 real projects with measurable business KPIs, and (3) Fast learning attitude shown through self-built work."},
    ],
    "faqs": [
        {"q": "Do I have to pay before trying the platform?", "a": "No! All Free Student Resources (Cheat Sheets, Roadmap Generator, Project Blueprints), the Live ATS Resume Scorer, Interview Arena, and Lesson 01 of every course are 100% free."},
        {"q": "How do student coupon codes work?", "a": "Add any course or bundle to your cart, open the Cart Drawer, and apply PRAVIZ20 (20% off), STUDENT50 (₹250 off ₹999+), FIRST100 (₹100 off ₹299+), or FREEWEB (free ₹99 Sunday Webinar). The discount is verified securely by the FastAPI backend."},
        {"q": "What payment methods are supported?", "a": "Checkout supports UPI/QR (GPay, PhonePe, Paytm), Debit/Credit Cards, and NetBanking with instant course unlocking and printable GST receipts."},
        {"q": "Can non-technical or B.Com/BA students learn Data Analytics here?", "a": "Yes! Our Excel, SQL, Power BI, and Business Analyst roadmap starts from absolute zero with practical business examples."},
    ],
    "sql_challenges": [
        {
            "id": "sql-1",
            "title": "Top 3 Highest-Paid Employees",
            "difficulty": "Medium",
            "prompt": "Write a SQL query using DENSE_RANK() to select the top 3 salaries per department from the employees table.",
            "must_include": ["select", "dense_rank", "over", "partition by", "order by", "employees"],
            "solution": "WITH r AS (\n  SELECT name, dept, salary, DENSE_RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS rnk\n  FROM employees\n)\nSELECT * FROM r WHERE rnk <= 3;",
        },
        {
            "id": "sql-2",
            "title": "Duplicate Email Detector",
            "difficulty": "Easy",
            "prompt": "Write a SQL query to find email addresses appearing more than once in the users table.",
            "must_include": ["select", "count", "from", "users", "group by", "having"],
            "solution": "SELECT email, COUNT(*) AS cnt FROM users GROUP BY email HAVING COUNT(*) > 1;",
        },
        {
            "id": "sql-3",
            "title": "Month-over-Month Growth",
            "difficulty": "Hard",
            "prompt": "Use LAG() over ordered months from monthly_sales to compare current revenue with the previous month.",
            "must_include": ["select", "lag", "over", "order by", "monthly_sales"],
            "solution": "SELECT month, revenue, LAG(revenue) OVER (ORDER BY month) AS prev_rev FROM monthly_sales;",
        },
        {
            "id": "sql-4",
            "title": "Customers With Zero Orders",
            "difficulty": "Easy",
            "prompt": "Use a LEFT JOIN between customers and orders to return customers who have never placed an order.",
            "must_include": ["select", "left join", "orders", "is null"],
            "solution": "SELECT c.name FROM customers c LEFT JOIN orders o ON c.id = o.customer_id WHERE o.id IS NULL;",
        },
    ],
}

SEED_BRANDING = {
    "brand_name": "Praviz Technologies Campus",
    "tagline": "Vision That Builds the Future.",
    "city": "Bhopal, Madhya Pradesh, India",
    "founders": ["Pranjal Joshi", "Syed Zaid Ali"],
    "palette": {"navy": "#071A36", "cyan": "#00B4D8", "amber": "#F59E0B"},
    "announcement": "Launch Offer: Use code PRAVIZ20 for 20% OFF any course or bundle — Sunday Live Masterclass at 11 AM IST!",
    "support_email": "support@praviztechnologies.in",
    "xp_coupon_threshold": 150,
    "xp_coupon_code": "XP30",
    "scam_shield_enabled": True,
    "scam_shield_xp": 30,
}


async def seed_database(db: AsyncIOMotorDatabase) -> None:
    ts = now_iso()

    # 1. Super Admin account (created only if missing; promotes legacy 'admin' role)
    admin_email = settings.DEFAULT_ADMIN_EMAIL.lower()
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        await db.users.insert_one(
            {
                "id": "usr-admin-01",
                "name": settings.DEFAULT_ADMIN_NAME,
                "email": admin_email,
                "handle": "praviz-admin",
                "password_hash": hash_password(settings.DEFAULT_ADMIN_PASSWORD),
                "role": "super_admin",
                "college": "Praviz Technologies HQ",
                "xp": 500,
                "streak": 30,
                "badges": {"founder-admin": "Praviz Core Mentor"},
                "awarded_xp_keys": [],
                "purchased_ids": [c["id"] for c in SEED_COURSES],
                "roadmap_done": {},
                "mastered_cards": {},
                "mcq_answers": {},
                "created_at": ts,
                "updated_at": ts,
            }
        )
        logger.info("Seeded default super_admin account: %s", admin_email)
    elif existing_admin.get("role") == "admin":
        await db.users.update_one({"email": admin_email}, {"$set": {"role": "super_admin"}})

    # 1b. Seed demo RBAC staff accounts (mentor, content_editor, finance_manager) if missing
    staff_seeds = [
        ("usr-staff-mentor", "Syed Zaid Ali", "mentor@praviztechnologies.in", "zaid-mentor", "mentor"),
        ("usr-staff-editor", "Content Editor", "editor@praviztechnologies.in", "praviz-editor", "content_editor"),
        ("usr-staff-finance", "Finance Manager", "finance@praviztechnologies.in", "praviz-finance", "finance_manager"),
    ]
    staff_hash = hash_password("Staff@2026")
    for uid, name, email, handle, role in staff_seeds:
        if not await db.users.find_one({"email": email}):
            await db.users.insert_one(
                {
                    "id": uid,
                    "name": name,
                    "email": email,
                    "handle": handle,
                    "password_hash": staff_hash,
                    "role": role,
                    "college": "Praviz Technologies HQ",
                    "xp": 0,
                    "streak": 1,
                    "badges": {},
                    "awarded_xp_keys": [],
                    "purchased_ids": [],
                    "roadmap_done": {},
                    "mastered_cards": {},
                    "mcq_answers": {},
                    "created_at": ts,
                    "updated_at": ts,
                }
            )

    # 2. Courses
    if await db.courses.count_documents({}) == 0:
        await db.courses.insert_many([{**c, "updated_at": ts} for c in SEED_COURSES])
        logger.info("Seeded %d courses.", len(SEED_COURSES))

    # 3. Coupons
    if await db.coupons.count_documents({}) == 0:
        await db.coupons.insert_many([{**cp, "updated_at": ts} for cp in SEED_COUPONS])
        logger.info("Seeded %d coupons.", len(SEED_COUPONS))

    # 4. Doubts
    if await db.doubts.count_documents({}) == 0:
        await db.doubts.insert_many([{**d, "created_at": ts} for d in SEED_DOUBTS])
        logger.info("Seeded %d campus doubts.", len(SEED_DOUBTS))

    # 5. Events & Portfolio
    if await db.events.count_documents({}) == 0:
        await db.events.insert_many([{**e, "updated_at": ts} for e in SEED_EVENTS])
    if await db.portfolio.count_documents({}) == 0:
        await db.portfolio.insert_many([{**p, "updated_at": ts} for p in SEED_PORTFOLIO])

    # 5b. Seed sample Online Live Classes (Zoom / Google Meet) — update URLs in /admin-console
    if await db.live_classes.count_documents({}) == 0:
        await db.live_classes.insert_many(
            [
                {
                    "id": "cls-open-01",
                    "title": "Free Sunday Orientation: ATS Resume & Placement Q&A",
                    "course_id": "free",
                    "platform": "google_meet",
                    "meeting_url": "https://meet.google.com/abc-defg-hij",
                    "passcode": "",
                    "mentor_name": "Pranjal Joshi",
                    "scheduled_at": "2026-12-28T11:00",
                    "duration_minutes": 60,
                    "status": "scheduled",
                    "notes": "Open to all registered campus students. Replace this link from Admin Console -> Online Classes.",
                    "join_count": 0,
                    "joined_user_ids": [],
                    "created_by": admin_email,
                    "updated_at": ts,
                },
                {
                    "id": "cls-sql-01",
                    "title": "Live SQL Window Functions & Case Study Session",
                    "course_id": "data-analytics-mastery",
                    "platform": "zoom",
                    "meeting_url": "https://us02web.zoom.us/j/1234567890",
                    "passcode": "PVZ2026",
                    "mentor_name": "Syed Zaid Ali",
                    "scheduled_at": "2026-12-29T19:00",
                    "duration_minutes": 90,
                    "status": "scheduled",
                    "notes": "Exclusive for Data Analytics Mastery & Pro Placement Pass students.",
                    "join_count": 0,
                    "joined_user_ids": [],
                    "created_by": admin_email,
                    "updated_at": ts,
                },
                {
                    "id": "cls-ai-01",
                    "title": "Live Python & GenAI Mini-App Build Workshop",
                    "course_id": "python-genai-bootcamp",
                    "platform": "google_meet",
                    "meeting_url": "https://meet.google.com/xyz-uvwx-rst",
                    "passcode": "",
                    "mentor_name": "Pranjal Joshi",
                    "scheduled_at": "2026-12-30T19:30",
                    "duration_minutes": 90,
                    "status": "scheduled",
                    "notes": "Exclusive for Python & GenAI Bootcamp / Mega-Bundle students.",
                    "join_count": 0,
                    "joined_user_ids": [],
                    "created_by": admin_email,
                    "updated_at": ts,
                },
            ]
        )

    # 6. Resources
    for key, value in SEED_RESOURCES.items():
        if not await db.resources.find_one({"key": key}):
            await db.resources.insert_one({"key": key, "value": value, "updated_at": ts})

    # 7. Branding CMS
    if not await db.cms_config.find_one({"key": "branding"}):
        await db.cms_config.insert_one({"key": "branding", "value": SEED_BRANDING, "updated_at": ts})

    # 8. Seed sample leaderboard student profiles if only admin exists
    if await db.users.count_documents({}) <= 1:
        sample_students = [
            ("usr-stu-01", "Aarav Sharma", "aarav@campus.demo", "aarav-sharma", "LNCT Bhopal", 420, 14),
            ("usr-stu-02", "Priya Nair", "priya@campus.demo", "priya-nair", "SGSITS Indore", 360, 11),
            ("usr-stu-03", "Rohan Verma", "rohan@campus.demo", "rohan-verma", "RGPV Bhopal", 285, 8),
        ]
        demo_hash = hash_password("Student@2026")
        for uid, name, email, handle, college, xp, streak in sample_students:
            await db.users.insert_one(
                {
                    "id": uid,
                    "name": name,
                    "email": email,
                    "handle": handle,
                    "password_hash": demo_hash,
                    "role": "student",
                    "college": college,
                    "xp": xp,
                    "streak": streak,
                    "badges": {"first-step": "Placement Starter"},
                    "awarded_xp_keys": [],
                    "purchased_ids": ["pro-placement-pass"],
                    "roadmap_done": {"da-1": True, "da-2": True},
                    "mastered_cards": {"fc-1": True},
                    "mcq_answers": {},
                    "created_at": ts,
                    "updated_at": ts,
                }
            )
