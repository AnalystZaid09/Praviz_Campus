import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Sparkles, ArrowRight, RotateCcw, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const QUESTIONS = [
  {
    id: 'goal',
    question: 'What is your #1 career goal right now?',
    options: [
      { value: 'coding', label: 'Build strong programming & DSA basics' },
      { value: 'analytics', label: 'Become a Data / Business Analyst' },
      { value: 'ds', label: 'Transition into Data Science & ML' },
      { value: 'ai', label: 'Build GenAI, LLMs & Agentic AI apps' },
    ],
  },
  {
    id: 'level',
    question: 'What is your current coding comfort level?',
    options: [
      { value: 'zero', label: 'Absolute beginner (never coded)' },
      { value: 'basic', label: 'Know basic syntax / loops' },
      { value: 'inter', label: 'Comfortable with Python / C / SQL' },
    ],
  },
  {
    id: 'stage',
    question: 'Where are you in your journey?',
    options: [
      { value: 'early', label: '1st / 2nd year college student' },
      { value: 'final', label: '3rd / Final year placement prep' },
      { value: 'grad', label: 'Graduate / career switcher' },
    ],
  },
  {
    id: 'hours',
    question: 'How many hours can you learn per week?',
    options: [
      { value: 'low', label: '3–5 hrs/week (steady pace)' },
      { value: 'mid', label: '6–10 hrs/week (balanced)' },
      { value: 'high', label: '10+ hrs/week (fast track)' },
    ],
  },
];

function computeRecommendation(ans) {
  if (ans.goal === 'ai') {
    if (ans.level === 'zero') {
      return {
        id: 'placement-mega-bundle',
        title: 'AI & Data Science Mega-Bundle (All 7 Courses)',
        badge: 'BEST FULL PATH',
        match: 96,
        why: 'Since you want to build GenAI & Agentic AI apps starting from zero, the Mega-Bundle pairs Python foundations with Data Science, ML/DL/NLP/CV, and Agentic AI.',
        steps: ['Python Programming Mastery', 'Data Science Complete', 'Deep Dive: ML/DL/NLP/CV', 'GenAI & Agentic AI'],
      };
    }
    return {
      id: 'genai-agentic-ai',
      title: 'Generative AI & Agentic AI Engineering Bootcamp',
      badge: 'TRENDING 2026',
      match: 97,
      why: 'Your coding comfort makes you ready to jump straight into LLM APIs, Hybrid RAG, tool-calling AI agents, and multi-agent SaaS deployment.',
      steps: ['LLM APIs & Prompting', 'RAG & Vector Databases', 'Agentic AI & Multi-Agents', 'Evals & Deployment'],
    };
  }

  if (ans.goal === 'ds') {
    if (ans.level === 'inter') {
      return {
        id: 'ml-dl-nlp-cv-deep-dive',
        title: 'Deep Dive: ML, Deep Learning, NLP & Computer Vision',
        badge: 'DEEP DIVE',
        match: 95,
        why: 'Level up from basics to PyTorch Deep Learning, Transformer NLP, and Computer Vision (CNNs & YOLO) with production projects.',
        steps: ['ML Internals & Ensembles', 'PyTorch Deep Learning', 'NLP & Transformers', 'Computer Vision & YOLO'],
      };
    }
    return {
      id: 'data-science-complete',
      title: 'Data Science Complete Track',
      badge: 'CAREER TRACK',
      match: 94,
      why: 'Perfect structured progression covering statistics, A/B testing, EDA, scikit-learn ML pipelines, and FastAPI deployment.',
      steps: ['Stats & Probability', 'Pandas & EDA Storytelling', 'Feature Eng & ML', 'FastAPI Deployment'],
    };
  }

  if (ans.goal === 'analytics') {
    return {
      id: 'data-analytics-mastery',
      title: 'Data Analytics Mastery (Excel + SQL + Power BI + Python)',
      badge: 'BESTSELLER',
      match: 96,
      why: 'Ideal fastest route to job-ready analyst roles with live Excel, SQL window functions, Power BI DAX dashboards, and Pandas capstones.',
      steps: ['Advanced Excel & Power Query', 'SQL & Window Functions', 'Power BI & DAX', 'Python Pandas Capstone'],
    };
  }

  // Coding & DSA goal
  if (ans.stage === 'early' && ans.level === 'zero') {
    return {
      id: 'c-programming',
      title: 'C Language Programming & Systems Foundations',
      badge: 'FOUNDATION',
      match: 93,
      why: 'Starting with C gives you rock-solid programming logic, memory/pointer intuition, and makes learning C++ and Python effortless.',
      steps: ['C Basics & Control Flow', 'Functions, Arrays & Strings', 'Pointers & Dynamic Memory', 'Structs & File I/O'],
    };
  }
  if (ans.stage === 'final' || ans.level === 'inter') {
    return {
      id: 'cpp-dsa',
      title: 'C++ Programming, STL & DSA Placement Track',
      badge: 'OA CRACKER',
      match: 96,
      why: 'Directly targets campus Online Assessments with Modern C++, STL containers, Sliding Window, Trees, Graphs, and Dynamic Programming.',
      steps: ['C++ & Deep OOP', 'STL Mastery', 'Linear & Tree Patterns', 'Graphs & DP'],
    };
  }
  return {
    id: 'python-programming',
    title: 'Python Programming Mastery (Zero to Production)',
    badge: 'CORE LANGUAGE',
    match: 95,
    why: 'Python is the easiest, most versatile first language — opening doors to automation, backend APIs, Data Science, and AI.',
    steps: ['Basics & Flow', 'Data Structures & Functions', 'OOP & Modules', 'APIs & Mini-Projects'],
  };
}

export default function TrackQuizModal({ open, onClose }) {
  const { user, openAuthModal } = useAuth();
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});

  if (!open) return null;

  const done = step >= QUESTIONS.length;
  const rec = done ? computeRecommendation(answers) : null;
  const progress = Math.min(100, Math.round(((done ? QUESTIONS.length : step + 1) / QUESTIONS.length) * 100));

  const pickOption = (qid, val) => {
    setAnswers((p) => ({ ...p, [qid]: val }));
    setStep((s) => s + 1);
  };

  const reset = () => {
    setAnswers({});
    setStep(0);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-navy-950/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="bg-navy-900 text-white p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-amberpvz-400 inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> 60-Second Career Quiz
            </span>
            <h3 className="font-extrabold text-lg">Find Your Exact Live Track</h3>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="w-full h-1.5 bg-slate-200 dark:bg-navy-800">
          <div
            className="h-full bg-gradient-to-r from-cyanpvz-500 to-amberpvz-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="p-6 space-y-5">
          {!done ? (
            <>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Question {step + 1} of {QUESTIONS.length}
              </div>
              <h4 className="text-lg font-extrabold text-navy-900 dark:text-white">
                {QUESTIONS[step].question}
              </h4>
              <div className="space-y-2.5">
                {QUESTIONS[step].options.map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => pickOption(QUESTIONS[step].id, opt.value)}
                    className="w-full text-left px-4 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 hover:border-cyanpvz-500 hover:bg-cyanpvz-500/5 text-xs font-bold text-navy-900 dark:text-slate-100 flex items-center justify-between transition"
                  >
                    <span>{opt.label}</span>
                    <ArrowRight className="w-4 h-4 text-cyanpvz-500 shrink-0" />
                  </button>
                ))}
              </div>
              {step > 0 && (
                <button
                  onClick={() => setStep((s) => s - 1)}
                  className="text-xs font-bold text-slate-500 hover:underline"
                >
                  ← Back
                </button>
              )}
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-navy-900 text-cyanpvz-400">
                  {rec.badge}
                </span>
                <span className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  {rec.match}% Career Match
                </span>
              </div>

              <h4 className="text-xl font-extrabold text-navy-900 dark:text-white">{rec.title}</h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{rec.why}</p>

              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                  Recommended Module Path
                </div>
                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {rec.steps.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {user ? (
                  <Link
                    to="/campus/store"
                    onClick={onClose}
                    className="flex-1 py-3 px-5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs text-center"
                  >
                    Open Track in Store →
                  </Link>
                ) : (
                  <button
                    onClick={() => {
                      onClose();
                      openAuthModal('register');
                    }}
                    className="flex-1 py-3 px-5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
                  >
                    Register Free to Unlock Roadmap →
                  </button>
                )}
                <button
                  onClick={reset}
                  className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Retake
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
