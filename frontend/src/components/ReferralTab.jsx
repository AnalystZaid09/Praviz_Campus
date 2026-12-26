import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Copy, Share2, Lock, CheckCircle2, Clock, MessageCircle } from 'lucide-react';
import { referralsAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR } from '../utils/format';

export default function ReferralTab() {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    referralsAPI
      .me()
      .then((d) => setData(d))
      .catch(() => showToast('Could not load referral details.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  if (loading) {
    return <div className="py-12 text-center text-xs text-slate-500">Loading referral tracker...</div>;
  }

  if (!data?.eligible) {
    return (
      <div className="card-glass p-8 max-w-xl mx-auto text-center space-y-4">
        <div className="h-14 w-14 rounded-2xl bg-amberpvz-500/15 text-amberpvz-500 mx-auto flex items-center justify-center">
          <Lock className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-extrabold text-navy-900 dark:text-white">
          Unlock Your 3-User Referral Cashback Code
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Purchase any subscription bundle (<strong>Pro Placement Pass</strong>,{' '}
          <strong>Mega-Bundle</strong>, or <strong>Career Accelerator</strong>) to unlock a
          personal referral code. Each of your <strong>3 friends gets 15% OFF</strong>, and{' '}
          <strong>you get 15% refunded per referral</strong> — up to <strong>45% back</strong>!
        </p>
        <Link
          to="/campus/store"
          className="inline-block px-6 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs"
        >
          Browse Subscription Plans →
        </Link>
      </div>
    );
  }

  const shareUrl = `${window.location.origin}/?ref=${data.referral_code}`;
  const whatsappInvite = `https://wa.me/?text=${encodeURIComponent(
    `🎓 Join me on *Praviz Technologies Campus* (Live Zoom/Meet classes in Python, C, C++, Data Analytics, Data Science, ML/DL/NLP/CV & GenAI/Agentic AI)!\n\nUse my referral code *${data.referral_code}* for an instant *15% OFF* your enrollment:\n${shareUrl}`
  )}`;

  const copyText = (val, label) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    showToast(`${label} copied!`);
  };

  return (
    <div className="space-y-6">
      {/* Main Referral Code Card */}
      <div className="rounded-3xl bg-gradient-to-br from-navy-900 via-navy-800 to-navy-950 border border-cyanpvz-500/30 text-white p-6 sm:p-8 grid lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest text-amberpvz-400">
            <Gift className="w-4 h-4" /> Refer 3 Friends · Get 15% Refund Each (Up to 45%)
          </div>
          <h3 className="text-2xl font-extrabold">Your Personal Referral Code</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Every friend who buys with your code gets <strong>15% instant discount</strong>, and you
            earn <strong>{formatINR(data.per_referral_refund)}</strong> refund (15% of your{' '}
            {formatINR(data.subscription_amount)} subscription). Valid for up to{' '}
            <strong>{data.max_referrals} successful referrals</strong>.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <div className="px-4 py-2.5 rounded-xl bg-navy-950 border border-cyanpvz-400/40 font-mono font-extrabold text-base text-cyanpvz-400 tracking-wider">
              {data.referral_code}
            </div>
            <button
              onClick={() => copyText(data.referral_code, 'Referral code')}
              className="px-4 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" /> Copy Code
            </button>
            <button
              onClick={() => copyText(shareUrl, 'Shareable referral link')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs inline-flex items-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" /> Copy Link
            </button>
            {data.remaining_slots > 0 && (
              <a
                href={whatsappInvite}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Share on WhatsApp
              </a>
            )}
          </div>
        </div>

        {/* 3-Slot Visual Meter */}
        <div className="lg:col-span-5 space-y-3 bg-white/5 border border-white/10 rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>Referral Slots Used</span>
            <span className="text-amberpvz-400">
              {data.used_slots} / {data.max_referrals}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((slot) => {
              const filled = slot <= data.used_slots;
              return (
                <div
                  key={slot}
                  className={`p-3 rounded-xl text-center border text-[11px] font-extrabold ${
                    filled
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                      : 'bg-navy-950/60 border-white/10 text-slate-400'
                  }`}
                >
                  <div>Slot {slot}</div>
                  <div className="text-xs mt-1">{filled ? '✓ 15% Earned' : 'Open'}</div>
                </div>
              );
            })}
          </div>
          <div className="text-[11px] text-slate-300">
            {data.remaining_slots > 0
              ? `${data.remaining_slots} slot(s) remaining • Up to ${formatINR(
                  data.remaining_slots * data.per_referral_refund
                )} more cashback available.`
              : 'Maximum 3 referrals reached! Thank you for sharing Praviz Campus.'}
          </div>
        </div>
      </div>

      {/* Refund Summary KPIs */}
      <div className="grid sm:grid-cols-3 gap-4 text-xs">
        <div className="card-glass p-5 space-y-1">
          <div className="text-slate-500 font-bold uppercase text-[10px]">Pending Refund</div>
          <div className="text-2xl font-extrabold text-amberpvz-600 dark:text-amberpvz-400">
            {formatINR(data.pending_refund_total)}
          </div>
        </div>
        <div className="card-glass p-5 space-y-1">
          <div className="text-slate-500 font-bold uppercase text-[10px]">Total Refunded</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatINR(data.refunded_total)}
          </div>
        </div>
        <div className="card-glass p-5 space-y-1">
          <div className="text-slate-500 font-bold uppercase text-[10px]">Max Total Cashback (3 × 15%)</div>
          <div className="text-2xl font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
            {formatINR(data.max_total_refund)}
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="card-glass overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 font-extrabold text-sm">
          Referral Payout History
        </div>
        {data.history.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No referrals redeemed yet. Share your link to earn your first 15% refund!
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-navy-900 text-white text-left">
              <tr>
                <th className="p-3.5">Friend</th>
                <th className="p-3.5">Order ID</th>
                <th className="p-3.5">Friend Saved (15%)</th>
                <th className="p-3.5">Your Refund (15%)</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {data.history.map((r) => (
                <tr key={r.id}>
                  <td className="p-3.5 font-bold">
                    {r.referee_name}{' '}
                    <span className="text-slate-400 font-normal">({r.referee_email_masked})</span>
                  </td>
                  <td className="p-3.5 font-mono text-[11px]">{r.order_id}</td>
                  <td className="p-3.5">{formatINR(r.friend_discount)}</td>
                  <td className="p-3.5 font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatINR(r.refund_amount)}
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        r.refund_status === 'refunded'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : r.refund_status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {r.refund_status === 'refunded' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      {r.refund_status}
                    </span>
                    {r.payout_reference && (
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        Ref: {r.payout_reference}
                      </div>
                    )}
                  </td>
                  <td className="p-3.5 text-slate-500">{formatDate(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
