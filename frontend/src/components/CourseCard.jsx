import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Award, PlayCircle, CheckCircle2, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';

export default function CourseCard({ course, onPreview }) {
  const { user, hasCourseAccess, openAuthModal } = useAuth();
  const { addItem, setDrawerOpen } = useCart();

  const owned = hasCourseAccess(course.id);
  const offPct =
    course.mrp > course.price ? Math.round(((course.mrp - course.price) / course.mrp) * 100) : 0;

  const handleEnrollAction = (openDrawer = false) => {
    if (!user) {
      openAuthModal('register');
      return;
    }
    addItem(course);
    if (openDrawer) setDrawerOpen(true);
  };

  return (
    <article className="card-glass flex flex-col justify-between overflow-hidden hover:border-cyanpvz-500/60 transition">
      <div className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-navy-900 dark:bg-cyanpvz-500/20 text-cyanpvz-400">
            {course.badge || course.category}
          </span>
          {owned ? (
            <span className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full">
              UNLOCKED
            </span>
          ) : offPct > 0 ? (
            <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full">
              {offPct}% OFF
            </span>
          ) : null}
        </div>
        <h3 className="font-extrabold text-navy-900 dark:text-white text-base leading-snug">
          {course.title}
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{course.desc}</p>
        <div className="flex flex-wrap gap-2 text-[11px] text-slate-500 dark:text-slate-400 pt-1">
          <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-navy-800 px-2 py-0.5 rounded-md">
            <Clock className="w-3 h-3" /> {course.duration}
          </span>
          <span className="inline-flex items-center gap-1 bg-slate-100 dark:bg-navy-800 px-2 py-0.5 rounded-md">
            <Award className="w-3 h-3" /> {course.level}
          </span>
        </div>
      </div>

      <div className="p-5 pt-3 border-t border-slate-100 dark:border-slate-700/60 bg-slate-50/70 dark:bg-navy-950/60 space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <span className="text-2xl font-extrabold text-navy-900 dark:text-white">
              {formatINR(course.price)}
            </span>
            {course.mrp > course.price && (
              <span className="text-xs text-slate-400 line-through ml-1.5">
                {formatINR(course.mrp)}
              </span>
            )}
          </div>
          {onPreview && (
            <button
              type="button"
              onClick={() => onPreview(course)}
              className="text-xs font-bold text-cyanpvz-600 dark:text-cyanpvz-400 hover:underline flex items-center gap-1"
            >
              <PlayCircle className="w-3.5 h-3.5" /> Free Preview
            </button>
          )}
        </div>

        {owned ? (
          <Link
            to={`/campus/courses/${course.id}`}
            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition flex items-center justify-center gap-1.5"
          >
            <CheckCircle2 className="w-4 h-4" /> Open Course Player
          </Link>
        ) : !user ? (
          <button
            type="button"
            onClick={() => openAuthModal('register')}
            className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs transition flex items-center justify-center gap-1.5"
          >
            <Lock className="w-3.5 h-3.5" /> Register to Enroll
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleEnrollAction(false)}
              className="py-2.5 rounded-xl border border-navy-800 dark:border-slate-600 text-navy-900 dark:text-white hover:bg-navy-800 hover:text-white font-bold text-xs transition"
            >
              Add to Cart
            </button>
            <button
              type="button"
              onClick={() => handleEnrollAction(true)}
              className="py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs transition"
            >
              Buy Now
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
