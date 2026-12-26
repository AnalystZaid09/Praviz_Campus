import React, { useEffect, useState } from 'react';
import { MessageSquareQuote, Trash2, Star } from 'lucide-react';
import { cmsAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/format';

const EMPTY = {
  id: '',
  name: '',
  college: '',
  track: 'Data Science Complete Track',
  role_or_outcome: '',
  quote: '',
  rating: 5,
};

export default function TestimonialsAdminTab() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);

  const load = () => {
    cmsAPI.testimonials().then((d) => setItems(d.testimonials || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await cmsAPI.upsertTestimonial({ ...form, rating: Number(form.rating) || 5 });
      showToast('Testimonial saved & published on Home page!');
      setForm(EMPTY);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await cmsAPI.removeTestimonial(id);
      showToast('Testimonial deleted.');
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={handleSave} className="card-glass p-5 space-y-3 h-fit text-xs">
        <h3 className="font-extrabold text-sm flex items-center gap-1.5">
          <MessageSquareQuote className="w-4 h-4 text-amberpvz-500" /> Add Student Testimonial
        </h3>
        <input
          required
          pattern="^[a-z0-9-]+$"
          placeholder="slug-id (e.g. tst-rahul)"
          value={form.id}
          onChange={(e) => setForm({ ...form, id: e.target.value.toLowerCase() })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono"
        />
        <input
          required
          placeholder="Student Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="College (e.g. LNCT Bhopal)"
            value={form.college}
            onChange={(e) => setForm({ ...form, college: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            type="number"
            min={1}
            max={5}
            placeholder="Rating (1-5)"
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </div>
        <input
          placeholder="Course / Track"
          value={form.track}
          onChange={(e) => setForm({ ...form, track: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <input
          placeholder="Outcome (e.g. Placed as Analyst)"
          value={form.role_or_outcome}
          onChange={(e) => setForm({ ...form, role_or_outcome: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <textarea
          required
          minLength={15}
          rows={3}
          placeholder="Student quote..."
          value={form.quote}
          onChange={(e) => setForm({ ...form, quote: e.target.value })}
          className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <button type="submit" className="w-full py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold">
          Publish Testimonial
        </button>
      </form>

      <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4 h-fit">
        {items.map((t) => (
          <div key={t.id} className="card-glass p-4 space-y-2 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-0.5 text-amberpvz-500">
                {Array.from({ length: t.rating || 5 }).map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-current" />
                ))}
              </div>
              <button
                onClick={() => handleDelete(t.id)}
                className="p-1 text-rose-500 hover:bg-rose-500/10 rounded"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="italic text-slate-600 dark:text-slate-300">“{t.quote}”</p>
            <div className="font-extrabold">{t.name}</div>
            <div className="text-[11px] text-slate-500">
              {t.college} · {t.track}
            </div>
            {t.role_or_outcome && (
              <div className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                {t.role_or_outcome}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
