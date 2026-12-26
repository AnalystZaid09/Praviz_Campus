import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Lock, PlayCircle, FileCode2 } from 'lucide-react';
import { coursesAPI, progressAPI } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';

export default function CoursePlayerPage() {
  const { courseId } = useParams();
  const { addItem, setDrawerOpen } = useCart();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [lockedCourse, setLockedCourse] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [completed, setCompleted] = useState({});
  const [activeLesson, setActiveLesson] = useState(null);

  useEffect(() => {
    setLoading(true);
    setLockedCourse(null);
    setErrorMsg('');

    coursesAPI
      .content(courseId)
      .then((res) => {
        setCourse(res.course);
        setModules(res.modules || []);
        setCompleted(res.completed_lessons || {});
        const firstLesson = res.modules?.[0]?.lessons?.[0] || null;
        setActiveLesson(firstLesson);
      })
      .catch(async (err) => {
        if (err?.response?.status === 403) {
          setErrorMsg(err.response.data?.detail || 'You do not have access to this course.');
          try {
            const meta = await coursesAPI.get(courseId);
            setLockedCourse(meta.course);
          } catch {}
        } else {
          setErrorMsg('Could not load course content.');
        }
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  const toggleLessonDone = async (lesson) => {
    const nextVal = !completed[lesson.key];
    setCompleted((p) => ({ ...p, [lesson.key]: nextVal }));
    try {
      await progressAPI.saveLesson({ lesson_key: lesson.key, completed: nextVal });
      showToast(nextVal ? 'Lesson marked completed!' : 'Lesson marked incomplete.');
    } catch {
      showToast('Could not save lesson progress.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Verifying course entitlement...
      </div>
    );
  }

  if (lockedCourse || errorMsg) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="card-glass p-8 space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-amberpvz-500/15 text-amberpvz-500 mx-auto flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">
            {lockedCourse ? lockedCourse.title : 'Course Locked'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{errorMsg}</p>
          {lockedCourse && (
            <div className="pt-2 space-y-3">
              <div className="text-2xl font-extrabold text-navy-900 dark:text-cyanpvz-400">
                {formatINR(lockedCourse.price)}
              </div>
              <div className="flex justify-center gap-3">
                <button
                  onClick={() => {
                    addItem(lockedCourse);
                    setDrawerOpen(true);
                  }}
                  className="px-6 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
                >
                  Enroll to Unlock
                </button>
                <Link
                  to="/campus/store"
                  className="px-5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold"
                >
                  View Bundles
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const allLessons = modules.flatMap((m) => m.lessons || []);
  const doneCount = allLessons.filter((l) => completed[l.key]).length;
  const pct = allLessons.length ? Math.round((doneCount / allLessons.length) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            to="/campus"
            className="text-xs font-bold text-cyanpvz-600 dark:text-cyanpvz-400 inline-flex items-center gap-1 hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Campus
          </Link>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">{course?.title}</h1>
        </div>
        <div className="card-glass px-4 py-2 text-xs font-bold">
          Progress: <span className="text-emerald-600 dark:text-emerald-400">{doneCount}/{allLessons.length} ({pct}%)</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 card-glass p-4 space-y-4 h-fit">
          {modules.map((mod) => (
            <div key={mod.module_no} className="space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                Module {mod.module_no} · {mod.title}
              </div>
              {(mod.lessons || []).map((lesson) => {
                const isActive = activeLesson?.key === lesson.key;
                const isDone = Boolean(completed[lesson.key]);
                return (
                  <button
                    key={lesson.key}
                    onClick={() => setActiveLesson(lesson)}
                    className={`w-full text-left p-2.5 rounded-xl text-xs flex items-start gap-2 transition ${
                      isActive
                        ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950 font-bold'
                        : 'hover:bg-slate-100 dark:hover:bg-navy-800'
                    }`}
                  >
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        isDone ? 'text-emerald-500' : 'opacity-40'
                      }`}
                    />
                    <div className="flex-1">
                      <div>{lesson.title}</div>
                      <div className="text-[10px] opacity-70">{lesson.duration}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 card-glass p-6 space-y-5 h-fit">
          {activeLesson ? (
            <>
              <div className="rounded-2xl bg-navy-950 aspect-video flex flex-col items-center justify-center text-white p-6 text-center space-y-3 border border-cyanpvz-500/20">
                {activeLesson.type === 'lab' ? (
                  <FileCode2 className="w-12 h-12 text-amberpvz-400" />
                ) : (
                  <PlayCircle className="w-12 h-12 text-cyanpvz-400" />
                )}
                <div className="font-extrabold text-base max-w-md">{activeLesson.title}</div>
                <p className="text-xs text-slate-300 max-w-lg">
                  Verified enrolled lesson · {activeLesson.duration}
                </p>
              </div>
              <div className="space-y-2">
                <h2 className="text-lg font-extrabold text-navy-900 dark:text-white">
                  {activeLesson.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeLesson.summary}
                </p>
              </div>
              <button
                onClick={() => toggleLessonDone(activeLesson)}
                className={`px-5 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-2 transition ${
                  completed[activeLesson.key]
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                {completed[activeLesson.key] ? 'Completed (Click to Undo)' : 'Mark Lesson Completed'}
              </button>
            </>
          ) : (
            <p className="text-xs text-slate-500">Select a lesson to begin.</p>
          )}
        </div>
      </div>
    </div>
  );
}
