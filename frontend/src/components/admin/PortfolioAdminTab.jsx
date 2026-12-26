import React, { useEffect, useState } from 'react';
import { Briefcase, Trash2, Edit3 } from 'lucide-react';
import { cmsAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/format';

const EMPTY_ITEM = {
  id: '',
  title: '',
  category: 'Analytics',
  client: 'Praviz Technologies Lab',
  summary: '',
  impact: '',
};

export default function PortfolioAdminTab() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_ITEM);
  const [editing, setEditing] = useState(false);

  const load = () => {
    cmsAPI.portfolio().then((d) => setItems(d.portfolio || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await cmsAPI.upsertPortfolio(form);
      showToast(editing ? `Updated "${form.id}"` : `Added portfolio item "${form.id}"`);
      setForm(EMPTY_ITEM);
      setEditing(false);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleEdit = (item) => {
    setForm({
      id: item.id,
      title: item.title,
      category: item.category || 'Analytics',
      client: item.client || 'Praviz Lab',
      summary: item.summary || '',
      impact: item.impact || '',
    });
    setEditing(true);
  };

  const handleDelete = async (id) => {
    try {
      await cmsAPI.removePortfolio(id);
      showToast(`Deleted "${id}"`);
      if (form.id === id) {
        setForm(EMPTY_ITEM);
        setEditing(false);
      }
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <form onSubmit={handleSave} className="card-glass p-5 space-y-3 h-fit text-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm flex items-center gap-1.5">
            <Briefcase className="w-4 h-4 text-cyanpvz-500" />
            {editing ? 'Edit Case Study' : 'Add Portfolio Item'}
          </h3>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_ITEM);
                setEditing(false);
              }}
              className="text-[11px] font-bold text-slate-500 hover:underline"
            >
              Cancel
            </button>
          )}
        </div>
        <input
          required
          disabled={editing}
          pattern="^[a-z0-9-]+$"
          placeholder="portfolio-slug-id"
          value={form.id}
          onChange={(e) => setForm({ ...form, id: e.target.value.toLowerCase() })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono disabled:opacity-60"
        />
        <input
          required
          placeholder="Project Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Category (Analytics / Web & AI)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            placeholder="Client / Lab"
            value={form.client}
            onChange={(e) => setForm({ ...form, client: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </div>
        <textarea
          rows={3}
          placeholder="Summary"
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <input
          placeholder="Impact metric (e.g. 22% fewer stockouts)"
          value={form.impact}
          onChange={(e) => setForm({ ...form, impact: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <button type="submit" className="w-full py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold">
          {editing ? 'Update Case Study' : 'Save Case Study'}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {items.length === 0 ? (
          <div className="card-glass p-10 text-center text-xs text-slate-500">
            No portfolio case studies yet.
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="card-glass p-4 flex items-start justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-cyanpvz-600 dark:text-cyanpvz-400">{item.id}</span>
                  <span className="px-2 py-0.5 rounded-full bg-navy-900 text-cyanpvz-400 font-bold text-[10px]">
                    {item.category}
                  </span>
                </div>
                <div className="font-extrabold text-sm">{item.title}</div>
                <div className="text-slate-500">{item.client}</div>
                <p className="text-slate-600 dark:text-slate-300">{item.summary}</p>
                {item.impact && (
                  <div className="text-emerald-600 dark:text-emerald-400 font-bold">
                    Impact: {item.impact}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleEdit(item)}
                  className="p-2 rounded-lg text-cyanpvz-600 hover:bg-cyanpvz-500/10"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(item.id)}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
