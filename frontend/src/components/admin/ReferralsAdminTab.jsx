import React, { useEffect, useState } from 'react';
import { Gift, CheckCircle2 } from 'lucide-react';
import { referralsAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate, formatINR } from '../../utils/format';

export default function ReferralsAdminTab() {
  const { showToast } = useToast();
  const [referrals, setReferrals] = useState([]);
  const [summary, setSummary] = useState({ total_count: 0, pending_amount: 0, refunded_amount: 0 });
  const [refNotes, setRefNotes] = useState({});

  const load = () => {
    referralsAPI
      .adminList()
      .then((d) => {
        setReferrals(d.referrals || []);
        setSummary(d.summary || {});
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id, refund_status) => {
    try {
      await referralsAPI.updateStatus(id, {
        refund_status,
        payout_reference: (refNotes[id] || '').trim(),
      });
      showToast(`Referral ${id} marked as ${refund_status}`);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4 text-xs">
        <div className="card-glass p-5 space-y-1">
          <div className="text-[10px] font-bold uppercase text-slate-500">Total Referrals</div>
          <div className="text-2xl font-extrabold text-navy-900 dark:text-white">
            {summary.total_count}
          </div>
        </div>
        <div className="card-glass p-5 space-y-1">
          <div className="text-[10px] font-bold uppercase text-slate-500">Pending Payouts</div>
          <div className="text-2xl font-extrabold text-amberpvz-600 dark:text-amberpvz-400">
            {formatINR(summary.pending_amount)}
          </div>
        </div>
        <div className="card-glass p-5 space-y-1">
          <div className="text-[10px] font-bold uppercase text-slate-500">Total Refunded</div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {formatINR(summary.refunded_amount)}
          </div>
        </div>
      </div>

      <div className="card-glass overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 font-extrabold text-sm flex items-center gap-2">
          <Gift className="w-4 h-4 text-amberpvz-500" /> Referral 15% Refund Payouts
        </div>
        {referrals.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No referral cashback payouts recorded yet.
          </div>
        ) : (
          <table className="w-full text-xs">
            <thead className="bg-navy-900 text-white text-left">
              <tr>
                <th className="p-3.5">Referrer</th>
                <th className="p-3.5">Friend / Order</th>
                <th className="p-3.5">Refund (15%)</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Payout Ref / Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {referrals.map((r) => (
                <tr key={r.id}>
                  <td className="p-3.5">
                    <div className="font-bold">{r.referrer_name}</div>
                    <div className="text-[11px] text-slate-500">{r.referrer_email}</div>
                    <div className="font-mono text-[10px] text-cyanpvz-600 dark:text-cyanpvz-400">
                      {r.referral_code}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <div className="font-bold">{r.referee_name}</div>
                    <div className="font-mono text-[11px] text-slate-500">{r.order_id}</div>
                    <div className="text-[10px] text-slate-400">{formatDate(r.created_at)}</div>
                  </td>
                  <td className="p-3.5 font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatINR(r.refund_amount)}
                    <div className="text-[10px] text-slate-400 font-normal">
                      Friend saved {formatINR(r.friend_discount)}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        r.refund_status === 'refunded'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : r.refund_status === 'rejected'
                          ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {r.refund_status}
                    </span>
                  </td>
                  <td className="p-3.5 space-y-1.5 min-w-[210px]">
                    {r.refund_status === 'refunded' ? (
                      <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {r.payout_reference || 'Processed'}
                      </div>
                    ) : (
                      <div className="flex flex-col gap-1.5">
                        <input
                          value={refNotes[r.id] || ''}
                          onChange={(e) => setRefNotes({ ...refNotes, [r.id]: e.target.value })}
                          placeholder="Razorpay Refund ID / UTR"
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-[11px]"
                        />
                        <div className="flex gap-1.5">
                          <button
                            onClick={() => updateStatus(r.id, 'refunded')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]"
                          >
                            Mark Refunded
                          </button>
                          <button
                            onClick={() => updateStatus(r.id, 'rejected')}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-600 font-bold text-[10px]"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
