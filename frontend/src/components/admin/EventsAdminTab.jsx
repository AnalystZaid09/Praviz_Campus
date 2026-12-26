import React, { useEffect, useState } from 'react';
import { Calendar, Trash2, Edit3 } from 'lucide-react';
import { cmsAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatINR } from '../../utils/format';

const EMPTY_EVENT = {
  id: '',
  title: '',
  date: '',
  mode: 'Live Online',
  fee: 0,
  description: '',
  register_url: '/store',
};

export default function EventsAdminTab() {
  const { showToast } = useToast();
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [editing, setEditing] = useState(false);

  const load = () => {
    cmsAPI.events().then((d) => setEvents(d.events || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await cmsAPI.upsertEvent({ ...form, fee: Number(form.fee) || 0 });
      showToast(editing ? `Updated event "${form.id}"` : `Created event "${form.id}"`);
      setForm(EMPTY_EVENT);
      setEditing(false);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleEdit = (ev) => {
    setForm({
      id: ev.id,
      title: ev.title,
      date: ev.date,
      mode: ev.mode || 'Live Online',
      fee: ev.fee || 0,
      description: ev.description || '',
      register_url: ev.register_url || '/store',
    });
    setEditing(true);
  };

  const handleDelete = async (id) => {
    try {
      await cmsAPI.removeEvent(id);
      showToast(`Deleted event "${id}"`);
      if (form.id === id) {
        setForm(EMPTY_EVENT);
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
            <Calendar className="w-4 h-4 text-amberpvz-500" />
            {editing ? 'Edit Event' : 'Create Event'}
          </h3>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_EVENT);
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
          placeholder="event-slug-id"
          value={form.id}
          onChange={(e) => setForm({ ...form, id: e.target.value.toLowerCase() })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono disabled:opacity-60"
        />
        <input
          required
          placeholder="Event Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <input
          required
          placeholder="Date & Time (e.g. Sunday · 11 AM IST)"
          value={form.date}
          onChange={(e) => setForm({ ...form, date: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Mode (Live Online)"
            value={form.mode}
            onChange={(e) => setForm({ ...form, mode: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            type="number"
            min={0}
            placeholder="Fee (₹)"
            value={form.fee}
            onChange={(e) => setForm({ ...form, fee: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </div>
        <input
          placeholder="Register URL (/store or https://...)"
          value={form.register_url}
          onChange={(e) => setForm({ ...form, register_url: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <textarea
          rows={3}
          placeholder="Event description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />
        <button type="submit" className="w-full py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold">
          {editing ? 'Update Event' : 'Save Event'}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {events.length === 0 ? (
          <div className="card-glass p-10 text-center text-xs text-slate-500">
            No events yet. Add one to display on the Home page.
          </div>
        ) : (
          events.map((ev) => (
            <div key={ev.id} className="card-glass p-4 flex items-start justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-cyanpvz-600 dark:text-cyanpvz-400">{ev.id}</span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 font-bold text-[10px]">{ev.mode}</span>
                  <span className="font-extrabold text-amberpvz-600 dark:text-amberpvz-400">
                    {ev.fee > 0 ? formatINR(ev.fee) : 'FREE'}
                  </span>
                </div>
                <div className="font-extrabold text-sm">{ev.title}</div>
                <div className="text-slate-500">{ev.date}</div>
                <p className="text-slate-600 dark:text-slate-300">{ev.description}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleEdit(ev)}
                  className="p-2 rounded-lg text-cyanpvz-600 hover:bg-cyanpvz-500/10"
                  title="Edit"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => handleDelete(ev.id)}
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
