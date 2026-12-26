import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Wrench,
  ShoppingBag,
  Award,
  ArrowRight,
  Lock,
  CheckCircle2,
  Sparkles,
  Video,
  Trophy,
} from 'lucide-react';
import { challengesAPI, classesAPI, coursesAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/format';

export default function CampusHomePage() {
  const { user, refreshUser, hasCourseAccess } = useAuth();
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [nextClass, setNextClass] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [solutions, setSolutions] = useState({});

  const loadChallenges = () => {
    challengesAPI.list().then((d) => setChallenges(d.challenges || [])).catch(() => {});
  };

  useEffect(() => {
    coursesAPI.list().then((d) => setCourses(d.courses || [])).catch(() => {});
    classesAPI
      .list()
      .then((d) => {
        const upcoming = (d.classes || []).find(
          (c) => (c.status === 'live' || c.status === 'scheduled') && c.has_access
        );
        setNextClass(upcoming || null);
      })
      .catch(() => {});
    loadChallenges();
  }, []);

  const submitChallenge = async (ch) => {
    const sol = (solutions[ch.id] || '').trim();
    if (sol.length < 10) {
      showToast('Write at least 10 characters for your solution.', 'error');
      return;
    }
    try {
      const res = await challengesAPI.submit(ch.id, sol);
      showToast(res.message, res.passed ? 'success' : 'info');
      if (res.passed) {
        setSolutions((p) => ({ ...p, [ch.id]: '' }));
        loadChallenges();
        refreshUser();
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const unlocked = courses.filter((c) => hasCourseAccess(c.id));
  const locked = courses.filter((c) => !hasCourseAccess(c.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      {/* Welcome Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 border border-cyanpvz-500/30 p-7 sm:p-9 text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-amberpvz-400">
            <Sparkles className="w-3.5 h-3.5" /> Praviz Campus Workspace
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
            All free interview questions, cheat sheets, and career prep tools are unlocked below.
            Course players open strictly for programs included in your purchases or subscription.
          </p>
        </div>
        <div className="flex gap-3 shrink-0">
          <div className="px-4 py-3 rounded-2xl bg-white/10 text-center">
            <div className="text-xl font-extrabold text-amberpvz-400">{user?.xp || 0}</div>
            <div className="text-[10px] uppercase text-slate-300 font-bold">XP</div>
          </div>
          <div className="px-4 py-3 rounded-2xl bg-white/10 text-center">
            <div className="text-xl font-extrabold text-emerald-400">{unlocked.length}</div>
            <div className="text-[10px] uppercase text-slate-300 font-bold">Unlocked</div>
          </div>
        </div>
      </section>

      {/* Next Live Online Class Highlight */}
      {nextClass && (
        <section className="card-glass p-5 border-cyanpvz-500/50 bg-cyanpvz-500/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-cyanpvz-600 dark:text-cyanpvz-400">
              <Video className="w-3.5 h-3.5" />
              {nextClass.status === 'live' ? '● LIVE NOW' : 'Next Online Class'} ·{' '}
              {nextClass.platform === 'zoom' ? 'Zoom Meeting' : 'Google Meet'}
            </div>
            <h3 className="font-extrabold text-sm sm:text-base text-navy-900 dark:text-white">
              {nextClass.title}
            </h3>
            <p className="text-[11px] text-slate-500">
              {nextClass.scheduled_at} · {nextClass.duration_minutes} mins · Mentor: {nextClass.mentor_name}
            </p>
          </div>
          <Link
            to="/campus/classes"
            className="px-5 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs shrink-0 text-center"
          >
            Open Live Classes →
          </Link>
        </section>
      )}

      {/* Free Campus Access */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-500" /> Free With Your Account
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {[
            {
              to: '/campus/resources',
              Icon: BookOpen,
              title: 'Free Resources',
              desc: 'SQL/Python/Excel cheat sheets, roadmaps, PDFs & FAQs',
            },
            {
              to: '/campus/tools',
              Icon: Wrench,
              title: '11 Career Tools',
              desc: 'ATS checker, SQL Arena, Scam Shield, STAR Lab & more',
            },
            {
              to: '/campus/store',
              Icon: ShoppingBag,
              title: 'Courses & Pro Pass',
              desc: 'Browse individual courses or full-access bundles',
            },
            {
              to: '/campus/portal',
              Icon: Award,
              title: 'My Portal & Certs',
              desc: 'Doubts wall, leaderboard, certificates & invoices',
            },
          ].map(({ to, Icon, title, desc }) => (
            <Link
              key={to}
              to={to}
              className="card-glass p-5 space-y-2 hover:border-cyanpvz-500 transition group"
            >
              <Icon className="w-6 h-6 text-cyanpvz-500" />
              <div className="font-extrabold text-sm text-navy-900 dark:text-white flex items-center justify-between">
                {title}
                <ArrowRight className="w-4 h-4 opacity-50 group-hover:translate-x-0.5 transition" />
              </div>
              <p className="text-slate-500 dark:text-slate-400">{desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* My Unlocked Courses */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
            Your Unlocked Courses ({unlocked.length})
          </h2>
          <Link to="/campus/store" className="text-xs font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400 hover:underline">
            Browse More →
          </Link>
        </div>
        {unlocked.length === 0 ? (
          <div className="card-glass p-8 text-center space-y-3 text-xs">
            <Lock className="w-8 h-8 text-amberpvz-500 mx-auto" />
            <p className="font-bold text-navy-900 dark:text-white">
              You have free campus access only right now.
            </p>
            <p className="text-slate-500">
              Enroll in an individual course or Pro Placement Pass to unlock full course players.
            </p>
            <Link
              to="/campus/store"
              className="inline-block px-5 py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold"
            >
              View Courses &amp; Plans
            </Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {unlocked.map((c) => (
              <Link
                key={c.id}
                to={`/campus/courses/${c.id}`}
                className="card-glass p-5 space-y-2 hover:border-emerald-500 transition flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    Unlocked
                  </span>
                  <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">
                    {c.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2">{c.desc}</p>
                </div>
                <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 pt-2">
                  Open Course Player →
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Weekly Live Coding & AI Mini-Challenges */}
      {challenges.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amberpvz-500" /> Weekly Coding &amp; AI Mini-Challenges
          </h2>
          <div className="grid md:grid-cols-2 gap-5">
            {challenges.map((ch) => (
              <div key={ch.id} className="card-glass p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase">
                  <span className="px-2 py-0.5 rounded-full bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400">
                    {ch.track} · {ch.difficulty}
                  </span>
                  <span className="text-amberpvz-600 dark:text-amberpvz-400">
                    +{ch.xp_reward} XP · {ch.submissions_count || 0} solved
                  </span>
                </div>
                <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">{ch.title}</h3>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{ch.prompt}</p>
                {ch.solved ? (
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-extrabold inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Completed (+{ch.xp_reward} XP earned)
                  </div>
                ) : (
                  <div className="space-y-2">
                    <textarea
                      rows={3}
                      value={solutions[ch.id] || ''}
                      onChange={(e) => setSolutions({ ...solutions, [ch.id]: e.target.value })}
                      placeholder="Write your code snippet or system prompt here..."
                      className="w-full p-2.5 rounded-xl bg-navy-950 text-cyanpvz-400 font-mono text-[11px] border border-slate-700 focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
                    />
                    <button
                      onClick={() => submitChallenge(ch)}
                      className="px-4 py-2 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold"
                    >
                      Submit Solution (+{ch.xp_reward} XP)
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Locked Courses Teaser */}
      {locked.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
            <Lock className="w-4 h-4 text-slate-400" /> Available to Unlock ({locked.length})
          </h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {locked.slice(0, 3).map((c) => (
              <div key={c.id} className="card-glass p-5 space-y-2 opacity-90">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-slate-200 dark:bg-navy-800 text-slate-600 dark:text-slate-400">
                  Locked · Requires Enrollment
                </span>
                <h3 className="font-extrabold text-sm">{c.title}</h3>
                <Link
                  to="/campus/store"
                  className="inline-block text-xs font-extrabold text-amberpvz-600 dark:text-amberpvz-400 hover:underline pt-1"
                >
                  Unlock in Store →
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
