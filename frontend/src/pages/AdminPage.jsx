import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Tag,
  MessageSquare,
  Receipt,
  Settings,
  Trash2,
  Pin,
  Calendar,
  Briefcase,
  UploadCloud,
  ShieldCheck,
  LogOut,
  ExternalLink,
  Gift,
  Video,
} from 'lucide-react';
import { cmsAPI, couponsAPI, coursesAPI, doubtsAPI, ordersAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../utils/format';
import EventsAdminTab from '../components/admin/EventsAdminTab';
import PortfolioAdminTab from '../components/admin/PortfolioAdminTab';
import MediaVaultAdminTab from '../components/admin/MediaVaultAdminTab';
import UsersRbacAdminTab from '../components/admin/UsersRbacAdminTab';
import ReferralsAdminTab from '../components/admin/ReferralsAdminTab';
import ClassesAdminTab from '../components/admin/ClassesAdminTab';

const ALL_ADMIN_TABS = [
  { id: 'overview', label: 'Analytics', Icon: BarChart3, perm: 'analytics:view' },
  { id: 'classes', label: 'Online Classes', Icon: Video, perm: 'classes:manage' },
  { id: 'courses', label: 'Courses', Icon: BookOpen, perm: 'courses:manage' },
  { id: 'coupons', label: 'Coupons', Icon: Tag, perm: 'coupons:manage' },
  { id: 'referrals', label: 'Referral Payouts', Icon: Gift, perm: 'orders:view' },
  { id: 'events', label: 'Events', Icon: Calendar, perm: 'events:manage' },
  { id: 'portfolio', label: 'Portfolio', Icon: Briefcase, perm: 'portfolio:manage' },
  { id: 'media', label: 'Media Vault', Icon: UploadCloud, perm: 'media:manage' },
  { id: 'doubts', label: 'Doubts Moderation', Icon: MessageSquare, perm: 'doubts:moderate' },
  { id: 'orders', label: 'Orders', Icon: Receipt, perm: 'orders:view' },
  { id: 'branding', label: 'CMS Branding', Icon: Settings, perm: 'cms:manage' },
  { id: 'rbac', label: 'Users & RBAC', Icon: ShieldCheck, perm: 'users:manage' },
];

export default function AdminPage() {
  const { user, hasPermission, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const allowedTabs = useMemo(
    () => ALL_ADMIN_TABS.filter((t) => hasPermission(t.perm)),
    [hasPermission]
  );

  const [tab, setTab] = useState(allowedTabs[0]?.id || 'overview');
  const [summary, setSummary] = useState(null);
  const [courses, setCourses] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [doubts, setDoubts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [branding, setBranding] = useState({ announcement: '', support_email: '' });
  const [replyMap, setReplyMap] = useState({});

  const [courseForm, setCourseForm] = useState({
    id: '',
    title: '',
    category: 'course',
    badge: 'NEW',
    price: 999,
    mrp: 1999,
    duration: '6 Weeks',
    level: 'Beginner',
    desc: '',
  });
  const [couponForm, setCouponForm] = useState({
    code: '',
    type: 'percent',
    value: 15,
    min_order: 0,
    label: '',
  });

  useEffect(() => {
    if (allowedTabs.length > 0 && !allowedTabs.some((t) => t.id === tab)) {
      setTab(allowedTabs[0].id);
    }
  }, [allowedTabs, tab]);

  const loadAll = () => {
    if (hasPermission('analytics:view')) {
      cmsAPI.analytics().then((d) => setSummary(d.summary)).catch(() => {});
    }
    if (hasPermission('courses:manage')) {
      coursesAPI.list({ include_inactive: true }).then((d) => setCourses(d.courses || [])).catch(() => {});
    }
    if (hasPermission('coupons:manage')) {
      couponsAPI.list(true).then((d) => setCoupons(d.coupons || [])).catch(() => {});
    }
    if (hasPermission('doubts:moderate')) {
      doubtsAPI.list().then((d) => setDoubts(d.doubts || [])).catch(() => {});
    }
    if (hasPermission('orders:view')) {
      ordersAPI.list().then((d) => setOrders(d.orders || [])).catch(() => {});
    }
    if (hasPermission('cms:manage')) {
      cmsAPI.branding().then((d) => setBranding(d.branding || {})).catch(() => {});
    }
  };

  useEffect(() => {
    loadAll();
  }, [user?.role]);

  const handleLogout = () => {
    logout();
    navigate('/admin-console/login');
  };

  const saveCourse = async (e) => {
    e.preventDefault();
    try {
      await coursesAPI.create({
        ...courseForm,
        price: Number(courseForm.price),
        mrp: Number(courseForm.mrp),
        syllabus: [],
      });
      showToast(`Course "${courseForm.id}" created!`);
      setCourseForm({
        id: '',
        title: '',
        category: 'course',
        badge: 'NEW',
        price: 999,
        mrp: 1999,
        duration: '6 Weeks',
        level: 'Beginner',
        desc: '',
      });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const deleteCourse = async (id) => {
    try {
      await coursesAPI.remove(id);
      showToast(`Deleted course ${id}`);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const saveCoupon = async (e) => {
    e.preventDefault();
    try {
      await couponsAPI.upsert({
        ...couponForm,
        value: Number(couponForm.value),
        min_order: Number(couponForm.min_order),
        active: true,
      });
      showToast(`Saved coupon ${couponForm.code.toUpperCase()}`);
      setCouponForm({ code: '', type: 'percent', value: 15, min_order: 0, label: '' });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const sendReply = async (id) => {
    const text = (replyMap[id] || '').trim();
    if (!text) return;
    try {
      await doubtsAPI.reply(id, { mentor_reply: text });
      showToast('Mentor reply saved!');
      setReplyMap((p) => ({ ...p, [id]: '' }));
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const saveBranding = async (e) => {
    e.preventDefault();
    try {
      await cmsAPI.updateBranding(branding);
      showToast('Branding config saved to MongoDB!');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-100 dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      {/* Dedicated Admin Sidebar */}
      <aside className="w-64 shrink-0 bg-navy-900 text-white border-r border-white/10 hidden md:flex flex-col justify-between p-5">
        <div className="space-y-6">
          <div className="space-y-1">
            <div className="font-extrabold text-sm tracking-tight flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-amberpvz-400" />
              PRAVIZ ADMIN
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-cyanpvz-400">
              Role: {user?.role}
            </div>
          </div>

          <nav className="space-y-1">
            {allowedTabs.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition ${
                  tab === id
                    ? 'bg-amberpvz-500 text-navy-950'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" /> {label}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-2 pt-4 border-t border-white/10 text-xs">
          <div className="text-slate-400 truncate">{user?.email}</div>
          <Link
            to="/campus"
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 font-bold"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Open Campus
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-bold"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Console Content */}
      <div className="flex-1 min-w-0 p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-amberpvz-600 dark:text-amberpvz-400">
              RBAC Admin Console · /admin-console
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 dark:text-white">
              {allowedTabs.find((t) => t.id === tab)?.label || 'Console'}
            </h1>
          </div>
          <button
            onClick={handleLogout}
            className="md:hidden px-3 py-2 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-bold"
          >
            Sign Out
          </button>
        </div>

        {/* Mobile Tab Switcher */}
        <div className="flex md:hidden flex-wrap gap-2">
          {allowedTabs.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold ${
                tab === id
                  ? 'bg-amberpvz-500 text-navy-950'
                  : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'overview' && summary && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Revenue', val: formatINR(summary.revenue_inr) },
              { label: 'Orders', val: summary.orders_count },
              { label: 'Courses', val: summary.courses_count },
              { label: 'Active Coupons', val: summary.active_coupons },
              { label: 'Users', val: summary.users_count },
              { label: 'Total Student XP', val: summary.total_xp },
              { label: 'Certificates Issued', val: summary.certificates_issued },
              { label: 'Campus Doubts', val: summary.doubts_count },
            ].map((k) => (
              <div key={k.label} className="card-glass p-5 space-y-1">
                <div className="text-[11px] font-bold uppercase text-slate-500">{k.label}</div>
                <div className="text-2xl font-extrabold text-navy-900 dark:text-cyanpvz-400">
                  {k.val}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'courses' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form onSubmit={saveCourse} className="card-glass p-5 space-y-3 h-fit text-xs">
              <h3 className="font-extrabold text-sm">Add New Course</h3>
              <input
                required
                pattern="^[a-z0-9-]+$"
                placeholder="slug-id (e.g. react-mastery)"
                value={courseForm.id}
                onChange={(e) => setCourseForm({ ...courseForm, id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono"
              />
              <input
                required
                placeholder="Course title"
                value={courseForm.title}
                onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={courseForm.category}
                  onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                >
                  <option value="course">course</option>
                  <option value="bundle">bundle</option>
                  <option value="webinar">webinar</option>
                  <option value="kit">kit</option>
                </select>
                <input
                  placeholder="Badge"
                  value={courseForm.badge}
                  onChange={(e) => setCourseForm({ ...courseForm, badge: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Price"
                  value={courseForm.price}
                  onChange={(e) => setCourseForm({ ...courseForm, price: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="MRP"
                  value={courseForm.mrp}
                  onChange={(e) => setCourseForm({ ...courseForm, mrp: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                />
              </div>
              <textarea
                rows={3}
                placeholder="Short description"
                value={courseForm.desc}
                onChange={(e) => setCourseForm({ ...courseForm, desc: e.target.value })}
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold">
                Create Course
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {courses.map((c) => (
                <div key={c.id} className="card-glass p-4 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-mono text-[10px] text-cyanpvz-600 dark:text-cyanpvz-400">{c.id}</div>
                    <div className="font-extrabold text-sm">{c.title}</div>
                    <div className="text-slate-500">
                      {formatINR(c.price)} (MRP {formatINR(c.mrp)}) · {c.category}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteCourse(c.id)}
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'coupons' && (
          <div className="grid lg:grid-cols-3 gap-6">
            <form onSubmit={saveCoupon} className="card-glass p-5 space-y-3 h-fit text-xs">
              <h3 className="font-extrabold text-sm">Create / Update Coupon</h3>
              <input
                required
                placeholder="CODE (e.g. DIWALI25)"
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono uppercase"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={couponForm.type}
                  onChange={(e) => setCouponForm({ ...couponForm, type: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                >
                  <option value="percent">percent</option>
                  <option value="flat">flat</option>
                  <option value="webinar">webinar</option>
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Value"
                  value={couponForm.value}
                  onChange={(e) => setCouponForm({ ...couponForm, value: e.target.value })}
                  className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                />
              </div>
              <input
                type="number"
                min={0}
                placeholder="Min order ₹"
                value={couponForm.min_order}
                onChange={(e) => setCouponForm({ ...couponForm, min_order: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
              />
              <input
                placeholder="Label"
                value={couponForm.label}
                onChange={(e) => setCouponForm({ ...couponForm, label: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
              />
              <button type="submit" className="w-full py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold">
                Save Coupon
              </button>
            </form>

            <div className="lg:col-span-2 space-y-3">
              {coupons.map((cp) => (
                <div key={cp.code} className="card-glass p-4 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-mono font-extrabold text-amberpvz-600 dark:text-amberpvz-400">
                      {cp.code}
                    </span>{' '}
                    — {cp.type} {cp.value} (min ₹{cp.min_order})
                    <div className="text-slate-500">{cp.label}</div>
                  </div>
                  <button
                    onClick={async () => {
                      await couponsAPI.remove(cp.code);
                      showToast(`Deleted coupon ${cp.code}`);
                      loadAll();
                    }}
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'classes' && <ClassesAdminTab />}
        {tab === 'referrals' && <ReferralsAdminTab />}
        {tab === 'events' && <EventsAdminTab />}
        {tab === 'portfolio' && <PortfolioAdminTab />}
        {tab === 'media' && <MediaVaultAdminTab />}
        {tab === 'rbac' && <UsersRbacAdminTab />}

        {tab === 'doubts' && (
          <div className="space-y-4">
            {doubts.map((d) => (
              <div key={d.id} className="card-glass p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <div className="font-extrabold text-sm">{d.title}</div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={async () => {
                        await doubtsAPI.togglePin(d.id);
                        loadAll();
                      }}
                      className={`p-1.5 rounded-lg ${d.pinned ? 'text-amberpvz-500 bg-amberpvz-500/15' : 'text-slate-400'}`}
                    >
                      <Pin className="w-4 h-4" />
                    </button>
                    <button
                      onClick={async () => {
                        await doubtsAPI.remove(d.id);
                        showToast('Doubt removed.');
                        loadAll();
                      }}
                      className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-slate-600 dark:text-slate-300">{d.body}</p>
                {d.mentor_reply && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                    <strong>{d.mentor_name}:</strong> {d.mentor_reply}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={replyMap[d.id] || ''}
                    onChange={(e) => setReplyMap({ ...replyMap, [d.id]: e.target.value })}
                    placeholder="Write official mentor reply..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
                  />
                  <button
                    onClick={() => sendReply(d.id)}
                    className="px-4 py-2 rounded-xl bg-navy-900 dark:bg-cyanpvz-500 text-white dark:text-navy-950 font-extrabold"
                  >
                    Reply
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'orders' && (
          <div className="card-glass overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-navy-900 text-white text-left">
                <tr>
                  <th className="p-3.5">Order ID</th>
                  <th className="p-3.5">Student</th>
                  <th className="p-3.5">Payment Ref</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {orders.map((o) => (
                  <tr key={o.order_id}>
                    <td className="p-3.5 font-mono font-bold text-cyanpvz-600 dark:text-cyanpvz-400">
                      {o.order_id}
                    </td>
                    <td className="p-3.5">{o.student_name} ({o.student_email})</td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-500">
                      {o.razorpay_payment_id || o.coupon_code || '—'}
                    </td>
                    <td className="p-3.5">
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                          o.payment_status === 'failed'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : o.payment_status === 'pending'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="p-3.5 text-slate-500">{formatDate(o.created_at)}</td>
                    <td className="p-3.5 text-right font-extrabold">{formatINR(o.total_amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'branding' && (
          <form onSubmit={saveBranding} className="card-glass p-6 max-w-2xl space-y-4 text-xs">
            <h3 className="font-extrabold text-base">Live Site Branding &amp; Announcement</h3>
            <label className="block space-y-1 font-bold">
              Top Announcement Bar
              <input
                value={branding.announcement || ''}
                onChange={(e) => setBranding({ ...branding, announcement: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-normal"
              />
            </label>
            <label className="block space-y-1 font-bold">
              Support Email
              <input
                value={branding.support_email || ''}
                onChange={(e) => setBranding({ ...branding, support_email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-normal"
              />
            </label>
            <button type="submit" className="px-6 py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold">
              Save Branding to MongoDB
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
