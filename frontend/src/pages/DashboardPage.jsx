import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Trophy,
  MessageSquare,
  Receipt,
  ThumbsUp,
  CheckCircle2,
  Pin,
  Search,
  Sparkles,
  Gift,
} from 'lucide-react';
import {
  certificatesAPI,
  coursesAPI,
  doubtsAPI,
  ordersAPI,
  progressAPI,
} from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../utils/format';
import ReferralTab from '../components/ReferralTab';

export default function DashboardPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('courses');
  const [allCourses, setAllCourses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [certs, setCerts] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [doubts, setDoubts] = useState([]);
  const [certTrack, setCertTrack] = useState('Data Analytics Mastery');
  const [verifyId, setVerifyId] = useState('');
  const [verifiedCert, setVerifiedCert] = useState(null);
  const [doubtForm, setDoubtForm] = useState({ track: 'Placement', title: '', body: '' });

  const loadData = () => {
    coursesAPI.list().then((d) => setAllCourses(d.courses || [])).catch(() => {});
    ordersAPI.list().then((d) => setOrders(d.orders || [])).catch(() => {});
    certificatesAPI.mine().then((d) => setCerts(d.certificates || [])).catch(() => {});
    progressAPI.leaderboard().then((d) => setLeaderboard(d.leaderboard || [])).catch(() => {});
    doubtsAPI.list().then((d) => setDoubts(d.doubts || [])).catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const ownedCourses = allCourses.filter((c) => {
    const entitled = user?.entitled_ids || user?.purchased_ids || [];
    return entitled.includes(c.id) || (user?.permissions || []).includes('courses:manage');
  });
  const badges = Object.entries(user?.badges || {});
  const xpPct = Math.min(100, Math.round(((user?.xp || 0) / 150) * 100));

  const issueCert = async () => {
    try {
      const res = await certificatesAPI.issue({ track: certTrack, college: user?.college || '' });
      setCerts((prev) => [res.certificate, ...prev]);
      showToast(`Certificate issued: ${res.certificate.cert_id}`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const verifyCert = async (e) => {
    e.preventDefault();
    try {
      const res = await certificatesAPI.list(verifyId);
      setVerifiedCert(res);
    } catch {
      showToast('Verification lookup failed.', 'error');
    }
  };

  const submitDoubt = async (e) => {
    e.preventDefault();
    try {
      await doubtsAPI.create(doubtForm);
      setDoubtForm({ track: 'Placement', title: '', body: '' });
      showToast('Doubt posted to campus wall!');
      loadData();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const upvoteDoubt = async (id) => {
    try {
      await doubtsAPI.upvote(id);
      loadData();
    } catch {}
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      {/* KPI Header */}
      <div className="card-glass p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
            Student Portal
          </span>
          <h1 className="text-2xl font-extrabold text-navy-900 dark:text-white">
            Welcome, {user?.name}
          </h1>
          <p className="text-xs text-slate-500">
            {user?.college || 'Praviz Campus'} · {user?.email}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="px-4 py-2 rounded-xl bg-amberpvz-500/10 border border-amberpvz-500/30">
            <div className="text-lg font-extrabold text-amberpvz-600 dark:text-amberpvz-400">
              {user?.xp || 0}
            </div>
            <div className="text-[10px] font-bold text-slate-500 uppercase">Total XP</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-cyanpvz-500/10 border border-cyanpvz-500/30">
            <div className="text-lg font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
              {ownedCourses.length}
            </div>
            <div className="text-[10px] font-bold text-slate-500 uppercase">Courses</div>
          </div>
          <div className="px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
            <div className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
              {certs.length}
            </div>
            <div className="text-[10px] font-bold text-slate-500 uppercase">Certificates</div>
          </div>
        </div>
      </div>

      {/* XP Reward Bar */}
      <div className="card-glass p-5 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amberpvz-500" />
            Progress to VIP 30% OFF Coupon (<code className="text-amberpvz-500">XP30</code>)
          </span>
          <span>
            {user?.xp || 0} / 150 XP ({xpPct}%)
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyanpvz-500 to-amberpvz-500"
            style={{ width: `${xpPct}%` }}
          />
        </div>
        {badges.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {badges.map(([k, name]) => (
              <span
                key={k}
                className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-navy-900 text-cyanpvz-400"
              >
                🏅 {name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'courses', label: 'My Courses', Icon: BookOpen },
          { id: 'referrals', label: 'Refer & Earn (15%)', Icon: Gift },
          { id: 'certificates', label: 'Certificates', Icon: Award },
          { id: 'doubts', label: 'Peer Doubt Wall', Icon: MessageSquare },
          { id: 'leaderboard', label: 'Leaderboard', Icon: Trophy },
          { id: 'orders', label: 'Orders & Invoices', Icon: Receipt },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => {
              setTab(id);
              refreshUser();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
              tab === id
                ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* Courses */}
      {tab === 'courses' && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {ownedCourses.length === 0 ? (
            <div className="col-span-full card-glass p-12 text-center text-sm text-slate-500">
              No enrolled courses yet. Visit the Store to enroll and unlock lessons instantly.
            </div>
          ) : (
            ownedCourses.map((c) => (
              <div key={c.id} className="card-glass p-5 space-y-3 flex flex-col justify-between">
                <div className="space-y-3">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    Unlocked
                  </span>
                  <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">{c.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    <strong>Lesson 01:</strong> {c.lesson01}
                  </p>
                  <ul className="space-y-1 text-[11px] text-slate-500">
                    {(c.syllabus || []).map((s, i) => (
                      <li key={i} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to={`/campus/courses/${c.id}`}
                  className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-center text-xs font-extrabold transition"
                >
                  Open Course Player →
                </Link>
              </div>
            ))
          )}
        </div>
      )}

      {/* Referrals */}
      {tab === 'referrals' && <ReferralTab />}

      {/* Certificates */}
      {tab === 'certificates' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card-glass p-6 space-y-4">
            <h3 className="font-extrabold text-base text-navy-900 dark:text-white">
              Issue Verified Certificate
            </h3>
            <select
              value={certTrack}
              onChange={(e) => setCertTrack(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs font-bold"
            >
              <option>Python Programming Mastery</option>
              <option>C Language Programming</option>
              <option>C++ Programming, STL &amp; DSA</option>
              <option>Data Analytics Mastery</option>
              <option>Data Science Complete Track</option>
              <option>Deep Dive: ML, DL, NLP &amp; Computer Vision</option>
              <option>Generative AI &amp; Agentic AI Engineering</option>
              <option>Praviz Pro Placement Pass</option>
            </select>
            <button
              onClick={issueCert}
              className="px-5 py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold text-xs"
            >
              Generate Certificate ID
            </button>
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-700">
              {certs.map((c) => (
                <div key={c.cert_id} className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 text-xs space-y-0.5 border border-slate-200 dark:border-slate-700">
                  <div className="font-mono font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
                    {c.cert_id}
                  </div>
                  <div className="font-bold">{c.track}</div>
                  <div className="text-[11px] text-slate-500">Issued {formatDate(c.issued_at)}</div>
                </div>
              ))}
            </div>
          </div>

          <form onSubmit={verifyCert} className="card-glass p-6 space-y-4">
            <h3 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-cyanpvz-500" /> Verify Any Certificate
            </h3>
            <div className="flex gap-2">
              <input
                value={verifyId}
                onChange={(e) => setVerifyId(e.target.value.toUpperCase())}
                placeholder="PVZ-CERT-2026-XXXXXX"
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs font-mono uppercase"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-navy-900 text-white text-xs font-bold">
                Verify
              </button>
            </div>
            {verifiedCert && (
              <div
                className={`p-4 rounded-xl border text-xs ${
                  verifiedCert.ok
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-600 dark:text-rose-400'
                }`}
              >
                {verifiedCert.ok ? (
                  <div className="space-y-1">
                    <div className="font-extrabold">✓ Authentic Praviz Certificate</div>
                    <div>Holder: <strong>{verifiedCert.certificate.student_name}</strong></div>
                    <div>Track: {verifiedCert.certificate.track}</div>
                    <div>Issued: {formatDate(verifiedCert.certificate.issued_at)}</div>
                  </div>
                ) : (
                  <div>{verifiedCert.message || 'Certificate ID not found.'}</div>
                )}
              </div>
            )}
          </form>
        </div>
      )}

      {/* Doubts Wall */}
      {tab === 'doubts' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <form onSubmit={submitDoubt} className="card-glass p-5 space-y-3 h-fit">
            <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">Ask a Doubt</h3>
            <select
              value={doubtForm.track}
              onChange={(e) => setDoubtForm({ ...doubtForm, track: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
            >
              <option>Placement</option>
              <option>DSA</option>
              <option>Web Dev</option>
              <option>Data Analytics</option>
              <option>College Exams</option>
            </select>
            <input
              required
              minLength={5}
              placeholder="Short question title"
              value={doubtForm.title}
              onChange={(e) => setDoubtForm({ ...doubtForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
            />
            <textarea
              required
              minLength={10}
              rows={4}
              placeholder="Describe your question..."
              value={doubtForm.body}
              onChange={(e) => setDoubtForm({ ...doubtForm, body: e.target.value })}
              className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold text-xs">
              Post Doubt
            </button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {doubts.map((d) => (
              <div key={d.id} className="card-glass p-5 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-2">
                    {d.pinned && <Pin className="w-3.5 h-3.5 text-amberpvz-500" />}
                    <span className="px-2 py-0.5 rounded-full bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400 font-bold">
                      {d.track}
                    </span>
                    <span className="text-slate-500">{d.author} · {d.college}</span>
                  </div>
                  <button
                    onClick={() => upvoteDoubt(d.id)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-navy-800 font-bold flex items-center gap-1"
                  >
                    <ThumbsUp className="w-3 h-3" /> {d.upvotes}
                  </button>
                </div>
                <h4 className="font-extrabold text-sm text-navy-900 dark:text-white">{d.title}</h4>
                <p className="text-xs text-slate-600 dark:text-slate-300">{d.body}</p>
                {d.mentor_reply && (
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                    <div className="font-extrabold text-emerald-700 dark:text-emerald-400">
                      Mentor Reply — {d.mentor_name}
                    </div>
                    <p className="text-slate-700 dark:text-slate-200">{d.mentor_reply}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard */}
      {tab === 'leaderboard' && (
        <div className="card-glass overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-navy-900 text-white text-left">
              <tr>
                <th className="p-3.5">Rank</th>
                <th className="p-3.5">Student</th>
                <th className="p-3.5">College</th>
                <th className="p-3.5">Streak</th>
                <th className="p-3.5 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {leaderboard.map((row, idx) => (
                <tr key={row.handle}>
                  <td className="p-3.5 font-extrabold">#{idx + 1}</td>
                  <td className="p-3.5 font-bold">{row.name}</td>
                  <td className="p-3.5 text-slate-500">{row.college || '—'}</td>
                  <td className="p-3.5">{row.streak || 1} days</td>
                  <td className="p-3.5 text-right font-extrabold text-amberpvz-600 dark:text-amberpvz-400">
                    {row.xp} XP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="card-glass p-12 text-center text-sm text-slate-500">
              No orders placed yet.
            </div>
          ) : (
            orders.map((o) => (
              <div key={o.order_id} className="card-glass p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="font-mono font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
                    {o.order_id}
                  </div>
                  <div className="font-bold">
                    {o.items.map((i) => i.title).join(', ')}
                  </div>
                  <div className="text-slate-500">
                    {formatDate(o.created_at)} · {(o.payment_method || 'razorpay').toUpperCase()} · GST incl.{' '}
                    {formatINR(o.gst_amount)}
                    {o.coupon_code ? ` · Coupon: ${o.coupon_code}` : ''}
                    {o.razorpay_payment_id ? ` · Payment ID: ${o.razorpay_payment_id}` : ''}
                  </div>
                  {o.failure_reason && (
                    <div className="text-[11px] text-rose-500 font-semibold">
                      Failure: {o.failure_reason}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-lg font-extrabold text-navy-900 dark:text-white">
                    {formatINR(o.total_amount)}
                  </div>
                  <div
                    className={`text-[10px] font-extrabold uppercase ${
                      o.payment_status === 'failed'
                        ? 'text-rose-600 dark:text-rose-400'
                        : o.payment_status === 'pending'
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {o.payment_status}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
