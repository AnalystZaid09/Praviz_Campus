import React, { useEffect, useState } from 'react';
import { Trash2, Award, Sparkles } from 'lucide-react';
import { careerAPI, progressAPI } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../utils/format';

const PROMPTS = [
  'Tell me about a challenging bug or deadline you solved.',
  'Describe a project where you analyzed data to make a decision.',
  'Tell me about a conflict with a teammate and how you resolved it.',
  'Describe a time you learned a new technology quickly.',
];

export default function StarLabTool() {
  const { user, refreshUser, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const [stories, setStories] = useState([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    prompt_title: PROMPTS[0],
    situation: '',
    task: '',
    action: '',
    result: '',
  });
  const [latest, setLatest] = useState(null);

  const loadStories = () => {
    if (!user) return;
    careerAPI.listStar().then((d) => setStories(d.stories || [])).catch(() => {});
  };

  useEffect(() => {
    loadStories();
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Sign in to evaluate & save STAR stories in MongoDB!', 'info');
      openAuthModal('login');
      return;
    }
    setBusy(true);
    try {
      const res = await careerAPI.createStar(form);
      setLatest(res.story);
      setStories((prev) => [res.story, ...prev]);
      setForm({ ...form, situation: '', task: '', action: '', result: '' });
      showToast(`STAR story scored ${res.story.score}/100 & saved!`);
      progressAPI
        .awardXP({ amount: 25, reason_key: 'star-lab', badge_name: 'Storyteller' })
        .then((x) => {
          if (x.awarded) refreshUser();
        })
        .catch(() => {});
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await careerAPI.deleteStar(id);
      setStories((prev) => prev.filter((s) => s.id !== id));
      if (latest?.id === id) setLatest(null);
      showToast('Story deleted.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={handleSave} className="card-glass p-6 space-y-3 text-xs">
          <h2 className="font-extrabold text-lg text-navy-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-amberpvz-500" /> STAR Behavioral Story Lab
          </h2>
          <label className="block font-bold space-y-1">
            Interview Question
            <select
              value={form.prompt_title}
              onChange={(e) => setForm({ ...form, prompt_title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-normal"
            >
              {PROMPTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          {[
            { key: 'situation', label: 'S — Situation', ph: 'Context, team, project constraint...' },
            { key: 'task', label: 'T — Task', ph: 'Your specific responsibility or target...' },
            { key: 'action', label: 'A — Action', ph: 'Use strong verbs: built, automated, optimized...' },
            { key: 'result', label: 'R — Result', ph: 'Quantify outcome (e.g., cut latency by 40%, 500+ users)...' },
          ].map((f) => (
            <label key={f.key} className="block font-bold space-y-1">
              {f.label}
              <textarea
                required
                minLength={f.key === 'action' ? 15 : 10}
                rows={2}
                value={form[f.key]}
                onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                placeholder={f.ph}
                className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-normal focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
              />
            </label>
          ))}
          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 disabled:opacity-60 text-navy-950 font-extrabold"
          >
            {busy ? 'Scoring & Saving...' : 'Score & Save STAR Story (+25 XP)'}
          </button>
        </form>

        <div className="space-y-4">
          {latest ? (
            <div className="card-glass p-6 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-extrabold uppercase text-cyanpvz-600 dark:text-cyanpvz-400 flex items-center gap-1">
                  <Sparkles className="w-4 h-4" /> Latest Score
                </span>
                <span className="text-3xl font-extrabold text-navy-900 dark:text-white">
                  {latest.score}/100
                </span>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-navy-800 font-bold">
                  {latest.word_count} words
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md font-bold ${
                    latest.has_metric
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {latest.has_metric ? '✓ Metric Found' : 'Add Numbers'}
                </span>
              </div>
              {latest.action_verbs_used?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {latest.action_verbs_used.map((v) => (
                    <span
                      key={v}
                      className="px-2 py-0.5 rounded-full bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400 font-bold text-[10px]"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              )}
              {latest.tips?.length > 0 && (
                <ul className="space-y-1 pt-2 border-t border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300">
                  {latest.tips.map((t, i) => (
                    <li key={i}>• {t}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <div className="card-glass p-6 text-center text-xs text-slate-500">
              Submit a story to get instant verb, metric &amp; pacing feedback saved in MongoDB.
            </div>
          )}

          <div className="card-glass p-5 space-y-3">
            <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">
              Saved Stories ({stories.length})
            </h3>
            {stories.length === 0 ? (
              <p className="text-xs text-slate-500">
                {user ? 'No stories saved yet.' : 'Sign in to view your saved stories.'}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {stories.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-xs space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => setLatest(s)}
                        className="text-left font-bold hover:text-cyanpvz-500"
                      >
                        {s.prompt_title}
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                          {s.score}/100
                        </span>
                        <button
                          onClick={() => handleDelete(s.id)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500">{formatDate(s.updated_at)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
