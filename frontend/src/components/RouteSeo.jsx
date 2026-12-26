import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const ROUTE_META = [
  {
    match: (p) => p === '/',
    title: 'Praviz Technologies Campus — Live Coding, Data Science & AI Classes',
    desc: 'Live online Zoom & Google Meet batches in Python, C, C++ & DSA, Data Analytics, Data Science, ML/DL/NLP/CV, GenAI & Agentic AI. Founded by Pranjal Joshi & Syed Zaid Ali.',
    robots: 'index, follow',
  },
  {
    match: (p) => p === '/about',
    title: 'About Us — Praviz Technologies | Founders Pranjal Joshi & Syed Zaid Ali',
    desc: 'Learn about Praviz Technologies in Bhopal, India, our founders, mission, and real-world Data Science & AI case studies.',
    robots: 'index, follow',
  },
  {
    match: (p) => p.startsWith('/admin-console'),
    title: 'Admin Console — Praviz Technologies Campus',
    desc: 'Restricted RBAC staff management portal.',
    robots: 'noindex, nofollow',
  },
  {
    match: (p) => p === '/campus/classes',
    title: 'Live Classes (Zoom & Meet) — Praviz Campus',
    desc: 'View upcoming online Zoom & Google Meet class schedules, attendance, recordings, and notes.',
    robots: 'noindex, nofollow',
  },
  {
    match: (p) => p === '/campus/resources',
    title: 'Free Resources & Cheat Sheets — Praviz Campus',
    desc: 'Free SQL, Python, Power BI, Excel cheat sheets, roadmaps, project blueprints, and brochures.',
    robots: 'noindex, nofollow',
  },
  {
    match: (p) => p === '/campus/tools',
    title: 'Career Tools Suite — Praviz Campus',
    desc: 'ATS Resume Checker, SQL Arena, Scam Shield, STAR Lab, LinkedIn SEO, Job Tracker & Pomodoro Heatmap.',
    robots: 'noindex, nofollow',
  },
  {
    match: (p) => p === '/campus/store',
    title: 'Courses & Pro Subscriptions — Praviz Campus',
    desc: 'Enroll in Python, C, C++, Data Analytics, Data Science, ML/DL/NLP/CV, GenAI & Agentic AI live tracks.',
    robots: 'noindex, nofollow',
  },
  {
    match: (p) => p.startsWith('/campus/courses/'),
    title: 'Course Player — Praviz Campus',
    desc: 'Enrolled module-wise lessons and progress tracker.',
    robots: 'noindex, nofollow',
  },
  {
    match: (p) => p === '/campus/portal',
    title: 'Student Portal & Referrals — Praviz Campus',
    desc: 'Manage enrolled courses, 3×15% referral cashback, certificates, doubts wall, leaderboard, and orders.',
    robots: 'noindex, nofollow',
  },
  {
    match: (p) => p === '/campus',
    title: 'Campus Home — Praviz Technologies Campus',
    desc: 'Your authenticated student workspace with live classes, weekly challenges, and free resources.',
    robots: 'noindex, nofollow',
  },
];

function upsertMeta(name, content) {
  let tag = document.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export default function RouteSeo() {
  const { pathname } = useLocation();

  useEffect(() => {
    const entry = ROUTE_META.find((r) => r.match(pathname)) || ROUTE_META[0];
    document.title = entry.title;
    upsertMeta('description', entry.desc);
    upsertMeta('robots', entry.robots);
  }, [pathname]);

  return null;
}
