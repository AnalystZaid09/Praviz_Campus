import logging
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.config import settings
from app.core.security import hash_password, now_iso

logger = logging.getLogger("praviz.seed")

def _mod(cid: str, num: int, title: str, lessons: list[tuple[str, str, str, str]]) -> dict:
    return {
        "module_no": num,
        "title": title,
        "lessons": [
            {
                "key": f"{cid}-m{num}-l{i}",
                "title": l_title,
                "duration": dur,
                "type": l_type,
                "summary": summary,
                "preview": (num == 1 and i == 1),
            }
            for i, (l_title, dur, l_type, summary) in enumerate(lessons, start=1)
        ],
    }


SEED_COURSES = [
    {
        "id": "python-programming",
        "title": "Python Programming Mastery (Zero to Production)",
        "category": "course",
        "badge": "CORE LANGUAGE",
        "price": 1299,
        "mrp": 2999,
        "level": "Beginner to Advanced",
        "duration": "8 Weeks · Live Zoom/Meet",
        "desc": "Master Python from fundamentals to OOP, file handling, REST APIs, automation scripts, and real-world portfolio projects.",
        "lesson01": "Python Setup, Variables, Data Types & Writing Your First Script",
        "syllabus": [
            "Python Basics, Loops & Control Flow",
            "Data Structures & Functions",
            "Object-Oriented Programming & Modules",
            "Files, Exceptions, APIs & Mini-Projects",
        ],
        "modules": [
            _mod("python-programming", 1, "Python Basics & Control Flow", [
                ("Setup, Variables, Data Types & I/O", "45 min", "video", "Install Python/VS Code, dynamic typing, operators, and string formatting."),
                ("Conditionals, Loops & Logic Drills", "60 min", "lab", "If/elif/else, for/while loops, break/continue, and 15 coding exercises."),
            ]),
            _mod("python-programming", 2, "Data Structures & Functions", [
                ("Lists, Tuples, Sets & Dictionaries", "60 min", "video", "Comprehensions, slicing, hashing, and interview patterns."),
                ("Functions, Args, Lambdas & Recursion", "55 min", "lab", "Scope, *args/**kwargs, map/filter/reduce, and modular scripts."),
            ]),
            _mod("python-programming", 3, "Object-Oriented Programming (OOP)", [
                ("Classes, Inheritance, Polymorphism & Dunders", "65 min", "video", "Clean class design, encapsulation, decorators, and generators."),
                ("Mini-Project: Student Record Manager", "60 min", "lab", "Build a CLI/JSON-backed CRUD application using OOP."),
            ]),
            _mod("python-programming", 4, "Files, Errors, APIs & Automation", [
                ("File Handling, JSON/CSV & Exception Handling", "50 min", "video", "Context managers, logging, try/except/finally best practices."),
                ("Consuming REST APIs & Automation Project", "70 min", "lab", "Fetch live API data with requests/httpx and automate CSV reporting."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "c-programming",
        "title": "C Language Programming & Systems Foundations",
        "category": "course",
        "badge": "FOUNDATION",
        "price": 999,
        "mrp": 2499,
        "level": "Absolute Beginner",
        "duration": "6 Weeks · Live Zoom/Meet",
        "desc": "Build rock-solid programming logic, memory understanding, pointers, structures, and file I/O with C.",
        "lesson01": "How C Compiles to Machine Code + Your First Program",
        "syllabus": [
            "C Syntax, Operators & Control Flow",
            "Functions, Arrays & Strings",
            "Pointers, Dynamic Memory & Debugging",
            "Structures, File Handling & Capstone",
        ],
        "modules": [
            _mod("c-programming", 1, "C Basics & Control Statements", [
                ("GCC Setup, Data Types, Format Specifiers & Operators", "45 min", "video", "Compilation pipeline, scanf/printf, type casting."),
                ("Branching, Loops & Pattern Printing Lab", "60 min", "lab", "Switch-case, nested loops, and 20 placement logic patterns."),
            ]),
            _mod("c-programming", 2, "Functions, Arrays & Strings", [
                ("Functions, Recursion & Storage Classes", "55 min", "video", "Call by value, stack frames, static/extern/auto."),
                ("1D/2D Arrays, Sorting & String Manipulation", "65 min", "lab", "Matrix ops, binary search, custom string functions."),
            ]),
            _mod("c-programming", 3, "Pointers & Dynamic Memory", [
                ("Pointer Arithmetic, Double Pointers & Arrays", "65 min", "video", "Understanding addresses, dereferencing, and pass-by-reference."),
                ("malloc, calloc, realloc, free & Memory Leaks", "55 min", "lab", "Build dynamic arrays safely on the heap."),
            ]),
            _mod("c-programming", 4, "Structures, Unions & File I/O", [
                ("Structs, Typedef, Enums & Preprocessor Macros", "50 min", "video", "Composite records, bitfields, header files."),
                ("File Handling & Mini-Project: Bank Ledger", "70 min", "lab", "Persistent binary/text file storage with CRUD menu."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "cpp-dsa",
        "title": "C++ Programming, STL & DSA Placement Track",
        "category": "course",
        "badge": "OA CRACKER",
        "price": 1499,
        "mrp": 3499,
        "level": "Beginner to Interview-Ready",
        "duration": "10 Weeks · Live Zoom/Meet",
        "desc": "Master Modern C++, OOP, STL containers, and high-frequency Data Structures & Algorithms asked in campus OAs.",
        "lesson01": "Fast C++ Setup, References & Why Interviewers Prefer STL",
        "syllabus": [
            "C++ Fundamentals & Deep OOP",
            "Standard Template Library (STL) Mastery",
            "Linear & Tree Data Structures",
            "Graphs, Greedy & Dynamic Programming",
        ],
        "modules": [
            _mod("cpp-dsa", 1, "C++ Foundations & Deep OOP", [
                ("References, Namespaces, Inline & Overloading", "50 min", "video", "Moving cleanly from C to Modern C++."),
                ("Classes, Constructors, Virtual Functions & Polymorphism", "65 min", "video", "Operator overloading, abstract classes, vtable basics."),
            ]),
            _mod("cpp-dsa", 2, "C++ STL Mastery", [
                ("vector, pair, map, unordered_map, set & stack/queue", "60 min", "video", "Time complexities and choosing the right container."),
                ("Priority Queue, Sorting Comparators & OA Drills", "65 min", "lab", "Solve 15 timed STL problems."),
            ]),
            _mod("cpp-dsa", 3, "Core Data Structures & Patterns", [
                ("Sliding Window, Two Pointers & Binary Search on Answer", "70 min", "video", "Most repeated campus OA patterns."),
                ("Linked Lists, Trees, BST & Recursion/Backtracking", "80 min", "lab", "Traversals, LCA, height, subsets, and permutations."),
            ]),
            _mod("cpp-dsa", 4, "Graphs, Greedy & Dynamic Programming", [
                ("BFS, DFS, Dijkstra & Topological Sort", "75 min", "video", "Shortest path and cycle detection templates."),
                ("1D/2D DP: Memoization to Tabulation", "80 min", "lab", "Knapsack, LIS, LCS, and campus interview DP bank."),
            ]),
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
        "duration": "12 Weeks · Live Zoom/Meet",
        "desc": "Complete job-ready track covering Advanced Excel, SQL queries, Power BI DAX dashboards, and Python Pandas with 4 capstone projects.",
        "lesson01": "How Real Companies Use Data: Building Your First Sales KPI Dashboard",
        "syllabus": [
            "Advanced Excel: XLOOKUP, Pivot Tables & Power Query",
            "SQL Mastery: Joins, CTEs & Window Functions",
            "Power BI: Star Schema, DAX & Executive Dashboards",
            "Python Pandas EDA & Recruiter Capstone Projects",
        ],
        "modules": [
            _mod("data-analytics-mastery", 1, "Advanced Excel & Reporting", [
                ("XLOOKUP, SUMIFS, INDEX-MATCH & Dynamic Arrays", "55 min", "video", "Business formulas replacing slow manual sheets."),
                ("Power Query ETL & Interactive Pivot Dashboards", "65 min", "lab", "Clean messy CSV data and build an executive KPI sheet."),
            ]),
            _mod("data-analytics-mastery", 2, "SQL for Data Analysts", [
                ("Joins, Aggregations, HAVING & Subqueries", "60 min", "video", "Query multi-table e-commerce schemas cleanly."),
                ("CTEs & Window Functions (RANK, LAG, LEAD)", "70 min", "lab", "Solve 25 real company SQL interview queries."),
            ]),
            _mod("data-analytics-mastery", 3, "Power BI & DAX Storytelling", [
                ("Data Modeling & Star Schema Relationships", "60 min", "video", "Fact vs dimension tables, relationships, filters."),
                ("DAX Measures, YTD/YoY Growth & Live Dashboard", "75 min", "lab", "Publish a recruiter-ready sales & retention dashboard."),
            ]),
            _mod("data-analytics-mastery", 4, "Python Pandas & Capstone", [
                ("Data Cleaning, GroupBy & Matplotlib/Seaborn EDA", "65 min", "video", "Automate analyst workflows with Python notebooks."),
                ("Capstone Portfolio + GitHub README Review", "60 min", "lab", "Package 2 end-to-end analytics projects for resumes."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "data-science-complete",
        "title": "Data Science Complete Track (Stats, EDA, ML & Deployment)",
        "category": "course",
        "badge": "CAREER TRACK",
        "price": 2499,
        "mrp": 5499,
        "level": "Beginner to Job-Ready",
        "duration": "14 Weeks · Live Zoom/Meet",
        "desc": "End-to-end Data Science: statistics, probability, SQL/Pandas data wrangling, feature engineering, ML modeling, and API deployment.",
        "lesson01": "The Real Data Science Lifecycle: Problem Framing to Production",
        "syllabus": [
            "Statistics, Probability & Hypothesis Testing",
            "Data Wrangling, EDA & Visualization",
            "Feature Engineering & Classical ML Modeling",
            "Model Evaluation, FastAPI Deployment & Capstones",
        ],
        "modules": [
            _mod("data-science-complete", 1, "Math, Statistics & Probability", [
                ("Descriptive Stats, Distributions & Bayes Theorem", "60 min", "video", "Build intuition without drowning in proofs."),
                ("Hypothesis Testing, p-Values, t-Test & A/B Testing", "65 min", "lab", "Analyze real product experiment datasets."),
            ]),
            _mod("data-science-complete", 2, "Data Wrangling & Exploratory Analysis", [
                ("NumPy Vectorization & Advanced Pandas Pipelines", "60 min", "video", "Merging, reshaping, time-series resampling."),
                ("EDA Storytelling with Seaborn & Plotly", "60 min", "lab", "Uncover churn drivers and seasonality patterns."),
            ]),
            _mod("data-science-complete", 3, "Feature Engineering & ML Modeling", [
                ("Encoding, Scaling, Missing Data & Imbalanced Classes", "65 min", "video", "Avoid data leakage using scikit-learn Pipelines."),
                ("Regression, Classification, Trees & XGBoost", "80 min", "lab", "Cross-validation, GridSearchCV & SHAP explainability."),
            ]),
            _mod("data-science-complete", 4, "Deployment & Industry Capstones", [
                ("Serving Trained Models via FastAPI & Streamlit", "65 min", "video", "Turn notebooks into live portfolio apps."),
                ("Capstone: Customer Churn & Price Predictor", "75 min", "lab", "Present metrics, trade-offs, and business ROI."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "ml-dl-nlp-cv-deep-dive",
        "title": "Deep Dive: ML, Deep Learning, NLP & Computer Vision",
        "category": "course",
        "badge": "DEEP DIVE",
        "price": 3499,
        "mrp": 7999,
        "level": "Intermediate to Advanced",
        "duration": "16 Weeks · Live Zoom/Meet",
        "desc": "Master the full AI engineering stack: classical ML internals, PyTorch Deep Learning, Transformers/NLP, and Computer Vision (CNNs/YOLO).",
        "lesson01": "From Math Equations to PyTorch Tensors: Modern AI Architecture Map",
        "syllabus": [
            "Machine Learning Internals & Optimization",
            "Deep Learning & Neural Networks with PyTorch",
            "Natural Language Processing & Transformers",
            "Computer Vision: CNNs, Transfer Learning & YOLO",
        ],
        "modules": [
            _mod("ml-dl-nlp-cv-deep-dive", 1, "Deep Dive into Machine Learning (ML)", [
                ("Gradient Descent, Regularization, SVM & Kernel Tricks", "70 min", "video", "Understand loss surfaces, bias-variance, and tuning."),
                ("Ensemble Methods: Random Forest, Boosting & Stacking", "75 min", "lab", "Build Kaggle-grade tabular pipelines."),
            ]),
            _mod("ml-dl-nlp-cv-deep-dive", 2, "Deep Learning (DL) with PyTorch", [
                ("Backpropagation, Activations, BatchNorm & Optimizers", "75 min", "video", "Implement custom nn.Module networks and training loops."),
                ("GPU Training, Early Stopping & Experiment Tracking", "70 min", "lab", "Train and debug a deep classifier cleanly."),
            ]),
            _mod("ml-dl-nlp-cv-deep-dive", 3, "Natural Language Processing (NLP)", [
                ("Tokenization, TF-IDF, Word Embeddings & Attention", "75 min", "video", "How sequence models evolved into Transformers."),
                ("Fine-Tuning BERT/HuggingFace for Sentiment & NER", "85 min", "lab", "Deploy a domain text classifier & semantic search."),
            ]),
            _mod("ml-dl-nlp-cv-deep-dive", 4, "Computer Vision (CV)", [
                ("OpenCV Pipelines, CNNs, ResNet & Transfer Learning", "75 min", "video", "Image augmentation, feature maps, and evaluation metrics."),
                ("Object Detection with YOLO & Live CV Demo", "85 min", "lab", "Build a real-time detection/classification pipeline."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "genai-agentic-ai",
        "title": "Generative AI & Agentic AI Engineering Bootcamp",
        "category": "course",
        "badge": "TRENDING 2026",
        "price": 3499,
        "mrp": 7499,
        "level": "Beginner-Friendly to Advanced",
        "duration": "12 Weeks · Live Zoom/Meet",
        "desc": "Build production LLM apps: prompt engineering, embeddings, Hybrid RAG, tool-calling AI agents, multi-agent workflows, and evaluations.",
        "lesson01": "How LLMs, Embeddings & Autonomous AI Agents Actually Work",
        "syllabus": [
            "LLM Foundations, Prompting & Structured Outputs",
            "Embeddings, Vector Databases & Production RAG",
            "Agentic AI: Tool Calling, Memory & Planning",
            "Multi-Agent Orchestration, Evals & Deployment",
        ],
        "modules": [
            _mod("genai-agentic-ai", 1, "Generative AI & LLM APIs", [
                ("Tokens, Context Windows, System Prompts & JSON Mode", "60 min", "video", "Reliable prompting patterns with Gemini/OpenAI APIs."),
                ("Function Calling & Streaming Responses Lab", "65 min", "lab", "Build a FastAPI streaming AI assistant endpoint."),
            ]),
            _mod("genai-agentic-ai", 2, "RAG & Vector Databases", [
                ("Chunking Strategies, Embeddings & Semantic Retrieval", "70 min", "video", "Build accurate document Q&A with citations."),
                ("Hybrid RAG Project (PDF Knowledge Base)", "80 min", "lab", "Prevent hallucinations with reranking & grounding."),
            ]),
            _mod("genai-agentic-ai", 3, "Agentic AI Systems", [
                ("ReAct Loops, Tool Use, Short/Long-Term Memory", "75 min", "video", "Design reliable single agents with guardrails."),
                ("Multi-Agent Workflows (LangGraph / Orchestrators)", "85 min", "lab", "Build researcher + coder + reviewer autonomous agents."),
            ]),
            _mod("genai-agentic-ai", 4, "Evaluations, Safety & Deployment", [
                ("LLM Evals, Latency/Cost Optimization & Prompt Injection Defense", "65 min", "video", "Ship safe enterprise AI systems."),
                ("Capstone: Deploy Your Live Agentic AI SaaS", "80 min", "lab", "Full React + FastAPI + MongoDB + Agent deployment."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "pro-placement-pass",
        "title": "Praviz Pro Placement Pass (Core Coding + Analytics Bundle)",
        "category": "bundle",
        "badge": "MOST POPULAR",
        "price": 2499,
        "mrp": 7999,
        "level": "All Levels • Job-Ready",
        "duration": "All-Access + Live Classes",
        "desc": "Subscription pass unlocking Python, C, C++ & DSA, Data Analytics Mastery, Live Zoom/Meet classes, verified certs, and 3×15% referral cashback.",
        "lesson01": "Your 90-Day Placement Roadmap Across Coding & Analytics",
        "syllabus": [
            "Full Access: Python, C Language, C++ & DSA",
            "Full Access: Data Analytics Mastery (Excel/SQL/Power BI/Python)",
            "Live Zoom & Google Meet Sessions + Recordings",
            "Unlock 3×15% Referral Cashback Code",
        ],
        "modules": [
            _mod("pro-placement-pass", 1, "Subscription Onboarding", [
                ("How to Use All Included Courses & Live Class Links", "20 min", "video", "Plan your weekly study calendar and referral cashback link."),
                ("Resume & Placement Readiness Baseline", "30 min", "lab", "Run your ATS scan and join the Sunday live Q&A."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "placement-mega-bundle",
        "title": "AI & Data Science Mega-Bundle (All 7 Courses Included)",
        "category": "bundle",
        "badge": "MAX VALUE",
        "price": 4999,
        "mrp": 15999,
        "level": "Complete Engineering Track",
        "duration": "Lifetime Access + Live Classes",
        "desc": "Unlocks every Praviz course: Python, C, C++ & DSA, Data Analytics, Data Science, Deep Dive (ML/DL/NLP/CV), and GenAI & Agentic AI!",
        "lesson01": "Mastering the Full Stack: Coding → Data → ML/DL/NLP/CV → Agentic AI",
        "syllabus": [
            "Python, C & C++ DSA Tracks",
            "Data Analytics & Data Science Complete Tracks",
            "Deep Dive: ML, DL, NLP & Computer Vision",
            "Generative AI & Agentic AI Engineering",
        ],
        "modules": [
            _mod("placement-mega-bundle", 1, "Mega-Bundle Mastery Roadmap", [
                ("Choosing Your Track: SDE vs Data vs AI Engineer", "25 min", "video", "Recommended sequence to finish all 7 tracks smoothly."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "career-accelerator",
        "title": "1-on-1 Career Accelerator (All Courses + Mentorship + Mocks)",
        "category": "bundle",
        "badge": "COHORT VIP",
        "price": 6999,
        "mrp": 19999,
        "level": "Final Year & Switchers",
        "duration": "8 Weeks Live 1:1 Mentorship",
        "desc": "Everything in the AI & Data Science Mega-Bundle plus 3 live 1-on-1 mock interviews, resume/LinkedIn rewrite, and guided referral outreach.",
        "lesson01": "1-on-1 Skill-Gap Audit & Personalized 8-Week Calendar",
        "syllabus": [
            "All 7 Courses + Live Zoom/Meet Classes Unlocked",
            "3 Live 1-on-1 Technical & HR Mock Interviews",
            "Line-by-Line Resume & LinkedIn Rewrite",
            "Direct Referral Outreach War Room",
        ],
        "modules": [
            _mod("career-accelerator", 1, "VIP Mentorship Kickoff", [
                ("Booking Your 1-on-1 Audit & Mock Schedule", "20 min", "video", "How to prep projects before your mentor review calls."),
            ]),
        ],
        "active": True,
    },
    {
        "id": "webinar-sunday",
        "title": "Sunday Live Career, AI & Resume Masterclass (11 AM IST)",
        "category": "webinar",
        "badge": "EVERY SUNDAY",
        "price": 99,
        "mrp": 299,
        "level": "Open to All Students",
        "duration": "2 Hours Live on Google Meet/Zoom",
        "desc": "High-impact live session every Sunday at 11 AM IST covering ATS resumes, AI careers, project strategy, and live Q&A.",
        "lesson01": "Live Workshop Agenda: ATS Teardown, AI Roadmap & Q&A",
        "syllabus": [
            "Live ATS Resume Audit & Fixes",
            "Choosing Between Data Science, ML/DL & GenAI",
            "How to Build Standout Agentic AI Projects",
            "Live Q&A with Founders Pranjal Joshi & Syed Zaid Ali",
        ],
        "modules": [
            _mod("webinar-sunday", 1, "Sunday Masterclass Session", [
                ("Join Link Delivered Inside /campus/classes", "120 min", "video", "Check the Live Classes tab every Sunday at 11 AM IST."),
            ]),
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

    # 2. Courses — idempotently insert new tracks & backfill missing modules without overwriting admin edits
    inserted_courses = 0
    backfilled_modules = 0
    for course in SEED_COURSES:
        existing_c = await db.courses.find_one({"id": course["id"]})
        if not existing_c:
            await db.courses.insert_one({**course, "updated_at": ts})
            inserted_courses += 1
        elif not existing_c.get("modules") and course.get("modules"):
            await db.courses.update_one(
                {"id": course["id"]},
                {"$set": {"modules": course["modules"], "syllabus": course["syllabus"]}},
            )
            backfilled_modules += 1
    if inserted_courses or backfilled_modules:
        logger.info(
            "Courses sync: inserted %d new tracks, backfilled modules on %d existing tracks.",
            inserted_courses,
            backfilled_modules,
        )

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
                    "recording_url": "",
                    "notes_url": "",
                    "join_count": 0,
                    "joined_user_ids": [],
                    "created_by": admin_email,
                    "updated_at": ts,
                },
            ]
        )

    # 5c. Seed Weekly Mini-Challenges (Tier 2)
    if await db.challenges.count_documents({}) == 0:
        await db.challenges.insert_many(
            [
                {
                    "id": "wk-py-dedup",
                    "title": "Deduplicate & Rank Top 3 Students (Python)",
                    "track": "Python",
                    "difficulty": "Easy",
                    "prompt": "Write a Python snippet using a dictionary/set or sorted() to remove duplicate student entries and print the top 3 by score.",
                    "required_keywords": ["def", "sorted", "return"],
                    "xp_reward": 50,
                    "active": True,
                    "updated_at": ts,
                },
                {
                    "id": "wk-genai-rag",
                    "title": "Design a Hallucination-Safe RAG Prompt",
                    "track": "GenAI & Agentic AI",
                    "difficulty": "Medium",
                    "prompt": "Write a system prompt that forces an LLM to answer strictly from retrieved context, cite sources, and say 'I don't know' when context is missing.",
                    "required_keywords": ["context", "cite", "source"],
                    "xp_reward": 60,
                    "active": True,
                    "updated_at": ts,
                },
            ]
        )

    # 5d. Seed Starter Student Testimonials (Tier 2 — editable/deletable in Admin CMS)
    if await db.testimonials.count_documents({}) == 0:
        await db.testimonials.insert_many(
            [
                {
                    "id": "tst-ananya",
                    "name": "Ananya Tiwari",
                    "college": "RGPV Bhopal",
                    "track": "Data Analytics Mastery",
                    "role_or_outcome": "Placed as Data Analyst Trainee",
                    "quote": "The live SQL window function sessions and Power BI capstone helped me answer every interview question confidently.",
                    "rating": 5,
                    "updated_at": ts,
                },
                {
                    "id": "tst-rohan",
                    "name": "Rohan Verma",
                    "college": "LNCT Bhopal",
                    "track": "C++ & DSA Track",
                    "role_or_outcome": "Cleared 3 Campus OA Rounds",
                    "quote": "Instead of random videos, the live Zoom pattern drills made Sliding Window, Trees, and DP finally click.",
                    "rating": 5,
                    "updated_at": ts,
                },
                {
                    "id": "tst-kavya",
                    "name": "Kavya Singh",
                    "college": "SGSITS Indore",
                    "track": "GenAI & Agentic AI",
                    "role_or_outcome": "Built Live Hybrid RAG Project",
                    "quote": "Deploying a working RAG + tool-calling AI agent gave my resume something real interviewers actually wanted to demo.",
                    "rating": 5,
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
