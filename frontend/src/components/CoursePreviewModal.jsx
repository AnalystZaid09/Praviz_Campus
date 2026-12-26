import React from 'react';
import { Link } from 'react-router-dom';
import { X, CheckCircle2, Lock, PlayCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';

export default function CoursePreviewModal({ course, onClose }) {
  const { user, hasCourseAccess, openAuthModal } = useAuth();
  const { addItem, setDrawerOpen } = useCart();

  if (!course) return null;

  const owned = hasCourseAccess(course.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-navy-950/75 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="bg-navy-900 text-white p-5 flex items-start justify-between gap-4">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyanpvz-400">
              Free Syllabus &amp; Lesson 01 Preview
            </span>
            <h3 className="font-extrabold text-base mt-1">{course.title}</h3>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-white/10">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-cyanpvz-500/10 border border-cyanpvz-500/30 text-xs space-y-1">
            <div className="font-extrabold text-navy-900 dark:text-cyanpvz-400 flex items-center gap-1.5">
              <PlayCircle className="w-4 h-4 shrink-0" />
              Lesson 01: {course.lesson01 || 'Live Batch Orientation & Setup'}
            </div>
            <p className="text-slate-600 dark:text-slate-300">{course.desc}</p>
          </div>

          <div>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              Module-Wise Syllabus Preview
            </h4>
            <ul className="space-y-2 text-xs">
              {(course.syllabus || []).map((s, idx) => (
                <li
                  key={idx}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700/70 flex items-center justify-between gap-2"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="font-semibold">
                      Module {idx + 1}: {s}
                    </span>
                  </div>
                  {!owned && idx > 0 && (
                    <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" title="Locked until enrollment" />
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700 gap-3">
            <div>
              <span className="text-2xl font-extrabold text-navy-900 dark:text-white">
                {formatINR(course.price)}
              </span>
              {course.mrp > course.price && (
                <span className="text-xs line-through text-slate-400 ml-2">
                  {formatINR(course.mrp)}
                </span>
              )}
            </div>

            {owned ? (
              <Link
                to={`/campus/courses/${course.id}`}
                onClick={onClose}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs"
              >
                Open Course Player
              </Link>
            ) : !user ? (
              <button
                onClick={() => {
                  onClose();
                  openAuthModal('register');
                }}
                className="px-5 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
              >
                Register Free to Enroll
              </button>
            ) : (
              <button
                onClick={() => {
                  addItem(course);
                  onClose();
                  setDrawerOpen(true);
                }}
                className="px-5 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
              >
                Enroll Now
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
