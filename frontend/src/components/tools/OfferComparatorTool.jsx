import React, { useState } from 'react';
import { Scale, Trophy } from 'lucide-react';
import { careerAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatINR } from '../../utils/format';

const DEFAULT_A = {
  company: 'Offer A (Startup)',
  ctc_lpa: 7.5,
  variable_pct: 10,
  joining_bonus: 50000,
  bond_months: 0,
  city_tier: 'metro',
  learning_score: 9,
};

const DEFAULT_B = {
  company: 'Offer B (Service MNC)',
  ctc_lpa: 5.5,
  variable_pct: 12,
  joining_bonus: 0,
  bond_months: 18,
  city_tier: 'tier2',
  learning_score: 6,
};

function OfferForm({ label, data, onChange }) {
  return (
    <div className="card-glass p-5 space-y-3 text-xs">
      <div className="font-extrabold text-sm text-navy-900 dark:text-white">{label}</div>
      <input
        value={data.company}
        onChange={(e) => onChange({ ...data, company: e.target.value })}
        placeholder="Company Name"
        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold"
      />
      <div className="grid grid-cols-2 gap-2.5">
        <label className="space-y-1 font-bold">
          CTC (LPA)
          <input
            type="number"
            min={0.5}
            step={0.5}
            value={data.ctc_lpa}
            onChange={(e) => onChange({ ...data, ctc_lpa: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </label>
        <label className="space-y-1 font-bold">
          Variable (%)
          <input
            type="number"
            min={0}
            max={60}
            value={data.variable_pct}
            onChange={(e) => onChange({ ...data, variable_pct: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </label>
        <label className="space-y-1 font-bold">
          Joining Bonus (₹)
          <input
            type="number"
            min={0}
            step={10000}
            value={data.joining_bonus}
            onChange={(e) => onChange({ ...data, joining_bonus: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </label>
        <label className="space-y-1 font-bold">
          Bond (Months)
          <input
            type="number"
            min={0}
            max={48}
            value={data.bond_months}
            onChange={(e) => onChange({ ...data, bond_months: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </label>
        <label className="space-y-1 font-bold">
          City Type
          <select
            value={data.city_tier}
            onChange={(e) => onChange({ ...data, city_tier: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          >
            <option value="metro">Metro (₹28k/mo CoL)</option>
            <option value="tier2">Tier-2 (₹15k/mo CoL)</option>
            <option value="remote">Remote (₹6k/mo CoL)</option>
          </select>
        </label>
        <label className="space-y-1 font-bold">
          Learning (1–10)
          <input
            type="number"
            min={1}
            max={10}
            value={data.learning_score}
            onChange={(e) => onChange({ ...data, learning_score: Number(e.target.value) })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </label>
      </div>
    </div>
  );
}

export default function OfferComparatorTool() {
  const { showToast } = useToast();
  const [offerA, setOfferA] = useState(DEFAULT_A);
  const [offerB, setOfferB] = useState(DEFAULT_B);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleCompare = async () => {
    setBusy(true);
    try {
      const res = await careerAPI.compareOffers({ offer_a: offerA, offer_b: offerB });
      setResult(res);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        <OfferForm label="Offer A" data={offerA} onChange={setOfferA} />
        <OfferForm label="Offer B" data={offerB} onChange={setOfferB} />
      </div>

      <button
        onClick={handleCompare}
        disabled={busy}
        className="px-6 py-3 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs flex items-center gap-2"
      >
        <Scale className="w-4 h-4" />
        {busy ? 'Comparing...' : 'Compare Savings-Adjusted Value'}
      </button>

      {result && (
        <div className="space-y-4">
          <div className="card-glass p-5 border-cyanpvz-500/50 bg-cyanpvz-500/5 flex items-start gap-3">
            <Trophy className="w-6 h-6 text-amberpvz-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-cyanpvz-600 dark:text-cyanpvz-400">
                Smart Verdict
              </div>
              <p className="text-sm font-bold text-navy-900 dark:text-white">{result.verdict}</p>
            </div>
          </div>

          <div className="card-glass overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-navy-900 text-white text-left">
                <tr>
                  <th className="p-3.5">Metric</th>
                  <th className="p-3.5">
                    {result.offer_a.company} {result.winner === 'a' && '🏆'}
                  </th>
                  <th className="p-3.5">
                    {result.offer_b.company} {result.winner === 'b' && '🏆'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                <tr>
                  <td className="p-3.5 font-bold">Fixed Annual Pay</td>
                  <td className="p-3.5">{formatINR(result.offer_a.fixed_annual)}</td>
                  <td className="p-3.5">{formatINR(result.offer_b.fixed_annual)}</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold">Est. Monthly In-Hand</td>
                  <td className="p-3.5 font-extrabold">{formatINR(result.offer_a.monthly_in_hand)}</td>
                  <td className="p-3.5 font-extrabold">{formatINR(result.offer_b.monthly_in_hand)}</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold">Est. Monthly Savings (after CoL)</td>
                  <td className="p-3.5 text-emerald-600 dark:text-emerald-400 font-bold">
                    {formatINR(result.offer_a.est_monthly_savings)}
                  </td>
                  <td className="p-3.5 text-emerald-600 dark:text-emerald-400 font-bold">
                    {formatINR(result.offer_b.est_monthly_savings)}
                  </td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold">1st-Year Net Value (+Bonus)</td>
                  <td className="p-3.5">{formatINR(result.offer_a.first_year_net_value)}</td>
                  <td className="p-3.5">{formatINR(result.offer_b.first_year_net_value)}</td>
                </tr>
                <tr>
                  <td className="p-3.5 font-bold">Composite Score</td>
                  <td className="p-3.5 text-lg font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
                    {result.offer_a.composite_score}/100
                  </td>
                  <td className="p-3.5 text-lg font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
                    {result.offer_b.composite_score}/100
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
