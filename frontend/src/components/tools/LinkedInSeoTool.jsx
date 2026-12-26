import React, { useEffect, useState } from 'react';
import { Linkedin, Copy, Sparkles } from 'lucide-react';
import { careerAPI, progressAPI } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/format';

export default function LinkedInSeoTool() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [form, setForm] = useState({
    target_role: 'data-analyst',
    headline: '',
    about: '',
    skills: '',
  });
  const [audit, setAudit] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    careerAPI
      .getLinkedInAudit()
      .then((d) => {
        if (d.audit) {
          setAudit(d.audit);
          setForm({
            target_role: d.audit.target_role || 'data-analyst',
            headline: d.audit.headline || '',
            about: d.audit.about || '',
            skills: d.audit.skills || '',
          });
        }
      })
      .catch(() => {});
  }, [user]);

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await careerAPI.runLinkedInAudit(form);
      setAudit(res.audit);
      showToast(`LinkedIn SEO Score: ${res.audit.score}/100`);
      if (user) {
        progressAPI
          .awardXP({ amount: 20, reason_key: 'linkedin-seo', badge_name: 'Profile Magnet' })
          .then((x) => {
            if (x.awarded) refreshUser();
          })
          .catch(() => {});
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <form onSubmit={handleAnalyze} className="card-glass p-6 space-y-3 text-xs">
        <h2 className="font-extrabold text-lg text-navy-900 dark:text-white flex items-center gap-2">
          <Linkedin className="w-5 h-5 text-cyanpvz-500" /> LinkedIn SEO Optimizer
        </h2>
        <select
          value={form.target_role}
          onChange={(e) => setForm({ ...form, target_role: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold"
        >
          <option value="data-analyst">Data Analyst</option>
          <option value="fullstack">Full-Stack Developer</option>
          <option value="ai-ml">AI &amp; ML Engineer</option>
          <option value="business-analyst">Business Analyst</option>
        </select>
        <input
          required
          minLength={5}
          placeholder="Your current headline (e.g. B.Tech Student | SQL | Power BI)"
          value={form.headline}
          onChange={(e) => setForm({ ...form, headline: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <textarea
          rows={5}
          placeholder="Paste your About / Summary section..."
          value={form.about}
          onChange={(e) => setForm({ ...form, about: e.target.value })}
          className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <input
          placeholder="Top skills (comma separated)"
          value={form.skills}
          onChange={(e) => setForm({ ...form, skills: e.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold"
        >
          {busy ? 'Auditing...' : 'Analyze LinkedIn SEO (+20 XP)'}
        </button>
      </form>

      <div className="card-glass p-6 space-y-4 text-xs">
        {!audit ? (
          <p className="py-16 text-center text-slate-500">
            Paste your LinkedIn headline &amp; About section to get recruiter search score and an optimized formula.
          </p>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="font-bold uppercase text-slate-500 flex items-center gap-1">
                <Sparkles className="w-4 h-4 text-amberpvz-500" /> Recruiter Search Score
              </span>
              <span className="text-3xl font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400">
                {audit.score}/100
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-navy-950 text-slate-100 space-y-2">
              <div className="flex items-center justify-between text-[10px] font-extrabold uppercase text-amberpvz-400">
                <span>Suggested High-Converting Headline</span>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(audit.suggested_headline).catch(() => {});
                    showToast('Headline copied!');
                  }}
                  className="flex items-center gap-1 text-cyanpvz-400 hover:underline"
                >
                  <Copy className="w-3 h-3" /> Copy
                </button>
              </div>
              <p className="font-semibold leading-relaxed">{audit.suggested_headline}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(audit.matched || []).map((k) => (
                <span key={k} className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-bold text-[11px]">
                  ✓ {k}
                </span>
              ))}
              {(audit.missing || []).map((k) => (
                <span key={k} className="px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-300 font-bold text-[11px]">
                  + {k}
                </span>
              ))}
            </div>
            {audit.tips?.length > 0 && (
              <ul className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                {audit.tips.map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
