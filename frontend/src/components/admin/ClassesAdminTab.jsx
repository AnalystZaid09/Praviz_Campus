import React, { useEffect, useState } from 'react';
import { Video, Trash2, Edit3, ExternalLink, Copy, Mail } from 'lucide-react';
import { classesAPI, coursesAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/format';

const EMPTY_CLASS = {
  title: '',
  course_id: 'free',
  platform: 'google_meet',
  meeting_url: '',
  passcode: '',
  mentor_name: 'Pranjal Joshi',
  scheduled_at: '2026-12-28T19:00',
  duration_minutes: 60,
  status: 'scheduled',
  notes: '',
  recording_url: '',
  notes_url: '',
};

export default function ClassesAdminTab() {
  const { showToast } = useToast();
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(EMPTY_CLASS);
  const [editingId, setEditingId] = useState(null);

  const load = () => {
    classesAPI.adminList().then((d) => setClasses(d.classes || [])).catch(() => {});
    coursesAPI.list({ include_inactive: true }).then((d) => setCourses(d.courses || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        duration_minutes: Number(form.duration_minutes) || 60,
      };
      if (editingId) {
        await classesAPI.update(editingId, payload);
        showToast('Online class updated!');
      } else {
        await classesAPI.create(payload);
        showToast('Online class scheduled & sent to eligible students!');
      }
      setForm(EMPTY_CLASS);
      setEditingId(null);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Check Zoom/Google Meet URL format.'), 'error');
    }
  };

  const quickStatus = async (id, status) => {
    try {
      await classesAPI.update(id, { status });
      showToast(`Class status updated to "${status}"`);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const startEdit = (cls) => {
    setForm({
      title: cls.title,
      course_id: cls.course_id || 'free',
      platform: cls.platform || 'google_meet',
      meeting_url: cls.meeting_url || '',
      passcode: cls.passcode || '',
      mentor_name: cls.mentor_name || '',
      scheduled_at: cls.scheduled_at || '',
      duration_minutes: cls.duration_minutes || 60,
      status: cls.status || 'scheduled',
      notes: cls.notes || '',
      recording_url: cls.recording_url || '',
      notes_url: cls.notes_url || '',
    });
    setEditingId(cls.id);
  };

  const handleDelete = async (id) => {
    try {
      await classesAPI.remove(id);
      showToast('Class deleted.');
      if (editingId === id) {
        setEditingId(null);
        setForm(EMPTY_CLASS);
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
            <Video className="w-4 h-4 text-cyanpvz-500" />
            {editingId ? 'Edit Online Class' : 'Schedule Zoom / Meet Class'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_CLASS);
              }}
              className="text-[11px] text-slate-500 font-bold hover:underline"
            >
              Cancel
            </button>
          )}
        </div>

        <input
          required
          placeholder="Class Title (e.g. SQL Joins Live Session)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />

        <label className="block font-bold space-y-1">
          Who Can Join?
          <select
            value={form.course_id}
            onChange={(e) => setForm({ ...form, course_id: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-normal"
          >
            <option value="free">Free — All Logged-In Students</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>

        <div className="grid grid-cols-2 gap-2">
          <select
            value={form.platform}
            onChange={(e) => setForm({ ...form, platform: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold"
          >
            <option value="google_meet">Google Meet</option>
            <option value="zoom">Zoom Meeting</option>
          </select>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          >
            <option value="scheduled">scheduled</option>
            <option value="live">live</option>
            <option value="completed">completed</option>
            <option value="cancelled">cancelled</option>
          </select>
        </div>

        <input
          required
          type="url"
          placeholder={
            form.platform === 'zoom'
              ? 'https://us02web.zoom.us/j/...'
              : 'https://meet.google.com/xxx-xxxx-xxx'
          }
          value={form.meeting_url}
          onChange={(e) => setForm({ ...form, meeting_url: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono text-[11px]"
        />

        <div className="grid grid-cols-2 gap-2">
          <input
            placeholder="Passcode (optional)"
            value={form.passcode}
            onChange={(e) => setForm({ ...form, passcode: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono"
          />
          <input
            placeholder="Mentor Name"
            value={form.mentor_name}
            onChange={(e) => setForm({ ...form, mentor_name: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            required
            type="datetime-local"
            value={form.scheduled_at}
            onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            required
            type="number"
            min={15}
            max={360}
            placeholder="Duration (min)"
            value={form.duration_minutes}
            onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </div>

        <textarea
          rows={2}
          placeholder="Notes / agenda for students"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />

        <input
          placeholder="Recording URL (https://... unlisted YouTube/Drive)"
          value={form.recording_url}
          onChange={(e) => setForm({ ...form, recording_url: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono text-[11px]"
        />
        <input
          placeholder="Class Notes PDF URL (https://... or /api/media/...)"
          value={form.notes_url}
          onChange={(e) => setForm({ ...form, notes_url: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono text-[11px]"
        />

        <button type="submit" className="w-full py-2.5 rounded-xl bg-amberpvz-500 text-navy-950 font-extrabold">
          {editingId ? 'Update Online Class' : 'Publish Class Link'}
        </button>
      </form>

      <div className="lg:col-span-2 space-y-3">
        {classes.length === 0 ? (
          <div className="card-glass p-12 text-center text-xs text-slate-500">
            No online classes scheduled yet.
          </div>
        ) : (
          classes.map((cls) => (
            <div key={cls.id} className="card-glass p-4 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold uppercase">
                    <span className="px-2 py-0.5 rounded-full bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400">
                      {cls.platform === 'zoom' ? 'Zoom' : 'Google Meet'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800">
                      {cls.course_id === 'free' ? 'Free Open' : cls.course_id}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        cls.status === 'live'
                          ? 'bg-rose-500 text-white'
                          : 'bg-amberpvz-500/15 text-amberpvz-600 dark:text-amberpvz-400'
                      }`}
                    >
                      {cls.status}
                    </span>
                    <span className="text-slate-500 font-normal">
                      {cls.join_count || 0} joins
                    </span>
                  </div>
                  <div className="font-extrabold text-sm">{cls.title}</div>
                  <div className="text-slate-500">
                    {cls.scheduled_at} · {cls.duration_minutes}m · Mentor: {cls.mentor_name}
                  </div>
                  <div className="flex items-center gap-2 pt-0.5">
                    <code className="font-mono text-[10px] text-slate-500 truncate max-w-xs">
                      {cls.meeting_url}
                    </code>
                    <button
                      onClick={() => {
                        navigator.clipboard?.writeText(cls.meeting_url).catch(() => {});
                        showToast('Link copied!');
                      }}
                      className="text-cyanpvz-600 dark:text-cyanpvz-400"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <a
                      href={cls.meeting_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-cyanpvz-600 dark:text-cyanpvz-400"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => startEdit(cls)}
                    className="p-2 rounded-lg text-cyanpvz-600 hover:bg-cyanpvz-500/10"
                    title="Edit"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(cls.id)}
                    className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                {cls.status !== 'live' && (
                  <button
                    onClick={() => quickStatus(cls.id, 'live')}
                    className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px]"
                  >
                    Go Live Now
                  </button>
                )}
                {cls.status !== 'completed' && (
                  <button
                    onClick={() => quickStatus(cls.id, 'completed')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px]"
                  >
                    Mark Completed
                  </button>
                )}
                {cls.status !== 'cancelled' && (
                  <button
                    onClick={async () => {
                      try {
                        const r = await classesAPI.notify(cls.id);
                        showToast(r.message, r.ok ? 'success' : 'info');
                      } catch (err) {
                        showToast(extractErrorMessage(err), 'error');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400 font-bold text-[10px] inline-flex items-center gap-1"
                  >
                    <Mail className="w-3 h-3" /> Email Reminder
                  </button>
                )}
                {cls.status !== 'cancelled' && (
                  <button
                    onClick={() => quickStatus(cls.id, 'cancelled')}
                    className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-navy-800 text-slate-700 dark:text-slate-300 font-bold text-[10px]"
                  >
                    Cancel Class
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
