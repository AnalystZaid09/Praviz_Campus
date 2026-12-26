import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Rocket,
  ShieldCheck,
  Terminal,
  FileSearch,
  Sparkles,
  Calendar,
  BookOpen,
  Lock,
  CheckCircle2,
  Star,
} from 'lucide-react';
import { cmsAPI, coursesAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import CourseCard from '../components/CourseCard';
import CoursePreviewModal from '../components/CoursePreviewModal';
import TrackQuizModal from '../components/TrackQuizModal';

export default function HomePage() {
  const { user, openAuthModal } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [branding, setBranding] = useState(null);
  const [events, setEvents] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [previewCourse, setPreviewCourse] = useState(null);
  const [quizOpen, setQuizOpen] = useState(false);

  useEffect(() => {
    coursesAPI.list().then((d) => setFeatured((d.courses || []).slice(0, 6))).catch(() => {});
    cmsAPI.branding().then((d) => setBranding(d.branding)).catch(() => {});
    cmsAPI.events().then((d) => setEvents(d.events || [])).catch(() => {});
    cmsAPI.testimonials().then((d) => setTestimonials(d.testimonials || [])).catch(() => {});
  }, []);

  return (
    <div className="space-y-16">
      {branding?.announcement && (
        <div className="bg-gradient-to-r from-navy-900 via-navy-800 to-navy-900 border-b border-cyanpvz-500/30 text-center px-4 py-2 text-[11px] font-bold text-amberpvz-400">
          {branding.announcement}
        </div>
      )}

      {/* Public Company Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyanpvz-500/10 border border-cyanpvz-500/30 text-cyanpvz-600 dark:text-cyanpvz-400 text-[11px] font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Praviz Technologies · Bhopal, India
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-navy-900 dark:text-white leading-tight tracking-tight">
            Vision That Builds the{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyanpvz-500 to-amberpvz-500">
              Future of Campus Careers
            </span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
            Founded by{' '}
            <strong className="text-navy-900 dark:text-white">
              Pranjal Joshi &amp; Syed Zaid Ali
            </strong>
            . Register for free to enter the main Praviz Campus platform with interview questions,
            cheat sheets, and placement tools — and unlock specialized courses or Pro subscriptions
            whenever you are ready.
          </p>
          <div className="flex flex-wrap gap-3">
            {user ? (
              <Link
                to="/campus"
                className="px-6 py-3 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-sm flex items-center gap-2 transition"
              >
                Enter Main Campus <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <button
                  onClick={() => openAuthModal('register')}
                  className="px-6 py-3 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-sm flex items-center gap-2 transition"
                >
                  Create Free Account <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => openAuthModal('login')}
                  className="px-6 py-3 rounded-xl bg-navy-900 hover:bg-navy-800 dark:bg-white/10 dark:hover:bg-white/15 text-white font-bold text-sm transition"
                >
                  Sign In to Campus
                </button>
              </>
            )}
            <button
              onClick={() => setQuizOpen(true)}
              className="px-6 py-3 rounded-xl border-2 border-cyanpvz-500/60 text-cyanpvz-600 dark:text-cyanpvz-400 font-extrabold text-sm hover:bg-cyanpvz-500/10 transition inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> Find My Track (60s Quiz)
            </button>
          </div>
        </div>

        <div className="lg:col-span-5">
          {!heroImgFailed ? (
            <img
              src="/assets/hero_optimized.jpg"
              alt="Praviz Technologies Campus Dashboard"
              onError={() => setHeroImgFailed(true)}
              className="w-full rounded-3xl border border-slate-200 dark:border-cyanpvz-500/30 shadow-2xl object-cover"
            />
          ) : (
            <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 border border-cyanpvz-500/30 p-8 text-white shadow-2xl space-y-5">
              <div className="text-xs font-extrabold uppercase tracking-widest text-cyanpvz-400">
                Inside Praviz Campus
              </div>
              <div className="space-y-3 text-xs">
                {[
                  { Icon: FileSearch, t: 'Free ATS Resume Scorer', d: 'Unlocks right after registration' },
                  { Icon: Terminal, t: 'Free SQL & Interview Questions', d: 'Cheat sheets, MCQs & flashcards' },
                  { Icon: ShieldCheck, t: 'Offer Scam Shield & Career Tools', d: 'STAR Lab, Job Tracker, Pomodoro' },
                  { Icon: Rocket, t: 'Subscription & Course Access', d: 'Strict access to what you enroll in' },
                ].map(({ Icon, t, d }) => (
                  <div
                    key={t}
                    className="flex items-start gap-3 p-3 rounded-2xl bg-white/5 border border-white/10"
                  >
                    <Icon className="w-5 h-5 text-amberpvz-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold">{t}</div>
                      <div className="text-slate-300 text-[11px]">{d}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Free vs Paid Tiers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-2">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
            How Access Works
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
            Start Free, Unlock Only What You Need
          </h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6 text-xs">
          <div className="card-glass p-6 space-y-3">
            <BookOpen className="w-7 h-7 text-cyanpvz-500" />
            <h3 className="text-lg font-extrabold">1. Public Website</h3>
            <p className="text-slate-600 dark:text-slate-300">
              Explore company vision, founders Pranjal Joshi &amp; Syed Zaid Ali, live events, and
              program previews.
            </p>
          </div>
          <div className="card-glass p-6 space-y-3 border-cyanpvz-500/40">
            <CheckCircle2 className="w-7 h-7 text-emerald-500" />
            <h3 className="text-lg font-extrabold">2. Free Campus Account</h3>
            <p className="text-slate-600 dark:text-slate-300">
              Register to enter <code>/campus</code> with free interview questions, MCQs, cheat
              sheets, roadmaps, and all 11 career prep tools.
            </p>
          </div>
          <div className="card-glass p-6 space-y-3 border-amberpvz-500/50">
            <Lock className="w-7 h-7 text-amberpvz-500" />
            <h3 className="text-lg font-extrabold">3. Course / Pro Access</h3>
            <p className="text-slate-600 dark:text-slate-300">
              Buy an individual course or Pro Placement Pass via Razorpay — you get strict,
              verified access to only the courses you enroll in.
            </p>
          </div>
        </div>
      </section>

      {/* Featured Program Previews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
              Catalog Preview
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              Popular Career Tracks &amp; Subscriptions
            </h2>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((course) => (
            <CourseCard key={course.id} course={course} onPreview={setPreviewCourse} />
          ))}
        </div>
      </section>

      {/* Upcoming Events */}
      {events.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <h2 className="text-2xl font-extrabold text-navy-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-amberpvz-500" /> Upcoming Live Events
          </h2>
          <div className="grid md:grid-cols-2 gap-5">
            {events.map((ev) => (
              <div key={ev.id} className="card-glass p-6 space-y-3">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="px-2.5 py-1 rounded-full bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400">
                    {ev.mode}
                  </span>
                  <span className="text-amberpvz-600 dark:text-amberpvz-400">
                    {ev.fee > 0 ? `₹${ev.fee}` : 'FREE'}
                  </span>
                </div>
                <h3 className="text-lg font-extrabold text-navy-900 dark:text-white">{ev.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">{ev.description}</p>
                <div className="flex items-center justify-between pt-2 text-xs">
                  <span className="font-semibold text-slate-500">{ev.date}</span>
                  {user ? (
                    <Link
                      to="/campus/store"
                      className="font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400 hover:underline"
                    >
                      Enroll in Campus →
                    </Link>
                  ) : (
                    <button
                      onClick={() => openAuthModal('register')}
                      className="font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400 hover:underline"
                    >
                      Register to Join →
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Student Testimonials & Outcomes Wall */}
      {testimonials.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-5">
          <div className="text-center space-y-1">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
              Student Stories
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              What Learners Build &amp; Achieve
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {testimonials.map((t) => (
              <div key={t.id} className="card-glass p-6 space-y-3 text-xs flex flex-col justify-between">
                <div className="space-y-2.5">
                  <div className="flex items-center gap-0.5 text-amberpvz-500">
                    {Array.from({ length: t.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="italic text-slate-600 dark:text-slate-300 leading-relaxed">
                    “{t.quote}”
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div className="font-extrabold text-navy-900 dark:text-white">{t.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {t.college} · {t.track}
                  </div>
                  {t.role_or_outcome && (
                    <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {t.role_or_outcome}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Interactive Career Quiz Modal & Public Syllabus Preview Drawer */}
      <TrackQuizModal open={quizOpen} onClose={() => setQuizOpen(false)} />
      <CoursePreviewModal course={previewCourse} onClose={() => setPreviewCourse(null)} />
    </div>
  );
}
