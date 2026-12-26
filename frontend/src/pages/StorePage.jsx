import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, CheckCircle2, Tag } from 'lucide-react';
import { couponsAPI, coursesAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import CourseCard from '../components/CourseCard';
import { formatINR } from '../utils/format';

const CATEGORIES = [
  { id: 'all', label: 'All Programs' },
  { id: 'bundle', label: 'Bundles' },
  { id: 'course', label: 'Courses' },
  { id: 'webinar', label: 'Webinars' },
  { id: 'kit', label: 'Digital Kits' },
];

export default function StorePage() {
  const { hasCourseAccess } = useAuth();
  const { addItem, applyCoupon, setDrawerOpen } = useCart();
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    coursesAPI
      .list({ category, q: search || undefined })
      .then((d) => setCourses(d.courses || []))
      .catch(() => showToast('Failed to load courses from backend.', 'error'))
      .finally(() => setLoading(false));
  }, [category, search, showToast]);

  useEffect(() => {
    couponsAPI.list().then((d) => setCoupons(d.coupons || [])).catch(() => {});
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
          Praviz Store
        </span>
        <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
          Courses, Placement Bundles &amp; Live Workshops
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Prices and coupon rules are loaded live from MongoDB and verified server-side on checkout.
        </p>
      </div>

      {/* Active Coupons Strip */}
      {coupons.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {coupons.map((cp) => (
            <button
              key={cp.code}
              onClick={() => {
                applyCoupon(cp.code);
                navigator.clipboard?.writeText(cp.code).catch(() => {});
                showToast(`Coupon ${cp.code} copied & applied!`);
              }}
              className="px-3 py-1.5 rounded-xl bg-amberpvz-500/10 border border-amberpvz-500/30 text-[11px] font-bold text-amberpvz-600 dark:text-amberpvz-400 flex items-center gap-1.5 hover:bg-amberpvz-500/20 transition"
            >
              <Tag className="w-3 h-3" />
              <span className="font-mono font-extrabold">{cp.code}</span>
              <span className="text-slate-600 dark:text-slate-300 font-normal">• {cp.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
                category === c.id
                  ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                  : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 text-xs focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
          />
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading catalog...</div>
      ) : courses.length === 0 ? (
        <div className="card-glass py-16 text-center text-sm text-slate-500">
          No courses match your current filter.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} onPreview={setPreview} />
          ))}
        </div>
      )}

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-navy-950/75 backdrop-blur-sm" onClick={() => setPreview(null)} />
          <div className="relative w-full max-w-lg bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="bg-navy-900 text-white p-5 flex items-start justify-between gap-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyanpvz-400">
                  Free Lesson 01 Preview
                </span>
                <h3 className="font-extrabold text-base mt-1">{preview.title}</h3>
              </div>
              <button onClick={() => setPreview(null)} className="p-1 rounded-lg hover:bg-white/10">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="p-3.5 rounded-xl bg-cyanpvz-500/10 border border-cyanpvz-500/30 text-xs">
                <div className="font-extrabold text-navy-900 dark:text-cyanpvz-400">
                  Lesson 01: {preview.lesson01 || 'Program Orientation & Setup'}
                </div>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{preview.desc}</p>
              </div>
              <div>
                <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Included Syllabus
                </h4>
                <ul className="space-y-1.5 text-xs">
                  {(preview.syllabus || []).map((s, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-2xl font-extrabold text-navy-900 dark:text-white">
                    {formatINR(preview.price)}
                  </span>
                  <span className="text-xs line-through text-slate-400 ml-2">
                    {formatINR(preview.mrp)}
                  </span>
                </div>
                {hasCourseAccess(preview.id) ? (
                  <Link
                    to={`/campus/courses/${preview.id}`}
                    onClick={() => setPreview(null)}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs"
                  >
                    Open Course Player
                  </Link>
                ) : (
                  <button
                    onClick={() => {
                      addItem(preview);
                      setPreview(null);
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
      )}
    </div>
  );
}
