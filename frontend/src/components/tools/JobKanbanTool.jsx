import React, { useEffect, useState } from 'react';
import { Briefcase, Plus, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import { careerAPI } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/format';

const STAGES = [
  { id: 'wishlist', label: 'Wishlist', tone: 'border-slate-300 dark:border-slate-700' },
  { id: 'applied', label: 'Applied', tone: 'border-cyanpvz-500/50' },
  { id: 'oa', label: 'OA / Test', tone: 'border-indigo-500/50' },
  { id: 'interview', label: 'Interview', tone: 'border-amberpvz-500/60' },
  { id: 'offer', label: 'Offer', tone: 'border-emerald-500/60' },
];

export default function JobKanbanTool() {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [form, setForm] = useState({
    company: '',
    role: '',
    status: 'applied',
    ctc_lpa: '',
    location: '',
  });

  const loadJobs = () => {
    if (!user) return;
    careerAPI.listJobs().then((d) => setJobs(d.jobs || [])).catch(() => {});
  };

  useEffect(() => {
    loadJobs();
  }, [user]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Sign in to save your job pipeline in MongoDB!', 'info');
      openAuthModal('login');
      return;
    }
    try {
      const payload = {
        company: form.company.trim(),
        role: form.role.trim(),
        status: form.status,
        location: form.location.trim(),
        ctc_lpa: form.ctc_lpa ? Number(form.ctc_lpa) : null,
      };
      await careerAPI.createJob(payload);
      setForm({ company: '', role: '', status: 'applied', ctc_lpa: '', location: '' });
      showToast('Application added to pipeline!');
      loadJobs();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const moveStage = async (job, direction) => {
    const idx = STAGES.findIndex((s) => s.id === job.status);
    const nextIdx = idx + direction;
    if (nextIdx < 0 || nextIdx >= STAGES.length) return;
    const nextStatus = STAGES[nextIdx].id;
    try {
      await careerAPI.updateJob(job.id, { status: nextStatus });
      setJobs((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j))
      );
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const removeJob = async (id) => {
    try {
      await careerAPI.deleteJob(id);
      setJobs((prev) => prev.filter((j) => j.id !== id));
      showToast('Application removed.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="card-glass p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-extrabold text-lg text-navy-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-cyanpvz-500" /> Job Application Kanban Tracker
          </h2>
          <span className="text-xs font-bold text-slate-500">
            Total Tracked: <strong className="text-navy-900 dark:text-white">{jobs.length}</strong>
          </span>
        </div>

        <form onSubmit={handleAdd} className="grid sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs">
          <input
            required
            placeholder="Company"
            value={form.company}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            required
            placeholder="Role (e.g. SDE-1)"
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            placeholder="City / Remote"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            type="number"
            step="0.5"
            min="0"
            placeholder="CTC (LPA)"
            value={form.ctc_lpa}
            onChange={(e) => setForm({ ...form, ctc_lpa: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          >
            {STAGES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold flex items-center justify-center gap-1"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>
      </div>

      {!user ? (
        <div className="card-glass p-10 text-center text-xs text-slate-500">
          Sign in to save and move your job applications across columns in MongoDB.
        </div>
      ) : (
        <div className="grid md:grid-cols-3 xl:grid-cols-5 gap-4">
          {STAGES.map((stage, stageIdx) => {
            const colJobs = jobs.filter((j) => j.status === stage.id);
            return (
              <div key={stage.id} className={`card-glass p-3.5 space-y-3 border-t-4 ${stage.tone}`}>
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span>{stage.label}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 text-[10px]">
                    {colJobs.length}
                  </span>
                </div>
                <div className="space-y-2.5 min-h-[120px]">
                  {colJobs.map((job) => (
                    <div
                      key={job.id}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 text-xs space-y-2"
                    >
                      <div>
                        <div className="font-extrabold text-navy-900 dark:text-white">
                          {job.company}
                        </div>
                        <div className="text-[11px] text-slate-500">{job.role}</div>
                        <div className="text-[10px] text-cyanpvz-600 dark:text-cyanpvz-400 font-bold mt-0.5">
                          {[job.location, job.ctc_lpa ? `${job.ctc_lpa} LPA` : null]
                            .filter(Boolean)
                            .join(' · ') || '—'}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-800">
                        <div className="flex gap-1">
                          <button
                            disabled={stageIdx === 0}
                            onClick={() => moveStage(job, -1)}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-navy-800 disabled:opacity-30"
                            title="Move left"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={stageIdx === STAGES.length - 1}
                            onClick={() => moveStage(job, 1)}
                            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-navy-800 disabled:opacity-30"
                            title="Move right"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          onClick={() => removeJob(job.id)}
                          className="p-1 rounded text-slate-400 hover:text-rose-500"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
