import React, { useEffect, useState } from 'react';
import { BookOpen, Trash2, Edit3, Plus, Layers, X } from 'lucide-react';
import { coursesAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatINR } from '../../utils/format';

const EMPTY_COURSE = {
  id: '',
  title: '',
  category: 'course',
  badge: 'NEW',
  price: 1499,
  mrp: 3499,
  duration: '8 Weeks · Live Zoom/Meet',
  level: 'Beginner to Advanced',
  desc: '',
  lesson01: '',
  active: true,
  modules: [],
};

export default function CoursesAdminTab() {
  const { showToast } = useToast();
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState(EMPTY_COURSE);
  const [editingId, setEditingId] = useState(null);
  const [loadingEdit, setLoadingEdit] = useState(false);

  const load = () => {
    coursesAPI
      .list({ include_inactive: true })
      .then((d) => setCourses(d.courses || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = async (course) => {
    setLoadingEdit(true);
    try {
      // Fetch full course including modules from the gated content endpoint (staff has courses:manage!)
      const detail = await coursesAPI.content(course.id);
      const full = detail.course || course;
      const mods = detail.modules || full.modules || [];
      setForm({
        id: full.id,
        title: full.title || '',
        category: full.category || 'course',
        badge: full.badge || '',
        price: full.price ?? 0,
        mrp: full.mrp ?? 0,
        duration: full.duration || '',
        level: full.level || '',
        desc: full.desc || '',
        lesson01: full.lesson01 || '',
        active: full.active !== false,
        modules: mods.map((m, mi) => ({
          module_no: m.module_no || mi + 1,
          title: m.title || '',
          lessons: (m.lessons || []).map((l, li) => ({
            key: l.key || `${full.id}-m${mi + 1}-l${li + 1}`,
            title: l.title || '',
            duration: l.duration || '45 min',
            type: l.type || 'video',
            summary: l.summary || '',
          })),
        })),
      });
      setEditingId(full.id);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not load course modules.'), 'error');
    } finally {
      setLoadingEdit(false);
    }
  };

  const resetForm = () => {
    setForm(EMPTY_COURSE);
    setEditingId(null);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const cleanedModules = form.modules.map((m, mi) => ({
      module_no: mi + 1,
      title: m.title.trim() || `Module ${mi + 1}`,
      lessons: (m.lessons || []).map((l, li) => ({
        key: l.key || `${form.id}-m${mi + 1}-l${li + 1}`,
        title: l.title.trim() || `Lesson ${li + 1}`,
        duration: l.duration.trim() || '45 min',
        type: l.type === 'lab' ? 'lab' : 'video',
        summary: l.summary.trim(),
        preview: mi === 0 && li === 0,
      })),
    }));
    const syllabus = cleanedModules.map((m) => m.title);

    const payload = {
      title: form.title.trim(),
      category: form.category,
      badge: form.badge.trim(),
      price: Number(form.price) || 0,
      mrp: Number(form.mrp) || 0,
      duration: form.duration.trim(),
      level: form.level.trim(),
      desc: form.desc.trim(),
      lesson01: form.lesson01.trim(),
      active: Boolean(form.active),
      syllabus,
      modules: cleanedModules,
    };

    try {
      if (editingId) {
        await coursesAPI.update(editingId, payload);
        showToast(`Updated course "${editingId}" & ${cleanedModules.length} modules!`);
      } else {
        await coursesAPI.create({ id: form.id.trim().toLowerCase(), ...payload });
        showToast(`Created course "${form.id}"!`);
      }
      resetForm();
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await coursesAPI.remove(id);
      showToast(`Deleted course "${id}"`);
      if (editingId === id) resetForm();
      load();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  // Module / Lesson helpers
  const addModule = () => {
    const nextNo = form.modules.length + 1;
    setForm((p) => ({
      ...p,
      modules: [
        ...p.modules,
        {
          module_no: nextNo,
          title: `Module ${nextNo}`,
          lessons: [
            {
              key: `${p.id || 'course'}-m${nextNo}-l1`,
              title: '',
              duration: '45 min',
              type: 'video',
              summary: '',
            },
          ],
        },
      ],
    }));
  };

  const removeModule = (mi) => {
    setForm((p) => ({ ...p, modules: p.modules.filter((_, idx) => idx !== mi) }));
  };

  const updateModuleTitle = (mi, val) => {
    setForm((p) => ({
      ...p,
      modules: p.modules.map((m, idx) => (idx === mi ? { ...m, title: val } : m)),
    }));
  };

  const addLesson = (mi) => {
    setForm((p) => ({
      ...p,
      modules: p.modules.map((m, idx) =>
        idx === mi
          ? {
              ...m,
              lessons: [
                ...m.lessons,
                {
                  key: `${p.id || 'course'}-m${mi + 1}-l${m.lessons.length + 1}-${Date.now().toString().slice(-3)}`,
                  title: '',
                  duration: '45 min',
                  type: 'video',
                  summary: '',
                },
              ],
            }
          : m
      ),
    }));
  };

  const removeLesson = (mi, li) => {
    setForm((p) => ({
      ...p,
      modules: p.modules.map((m, idx) =>
        idx === mi ? { ...m, lessons: m.lessons.filter((_, lIdx) => lIdx !== li) } : m
      ),
    }));
  };

  const updateLesson = (mi, li, field, val) => {
    setForm((p) => ({
      ...p,
      modules: p.modules.map((m, idx) =>
        idx === mi
          ? {
              ...m,
              lessons: m.lessons.map((l, lIdx) =>
                lIdx === li ? { ...l, [field]: val } : l
              ),
            }
          : m
      ),
    }));
  };

  return (
    <div className="grid xl:grid-cols-12 gap-6">
      {/* Editor Form */}
      <form onSubmit={handleSave} className="xl:col-span-6 card-glass p-5 space-y-4 h-fit text-xs">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-sm flex items-center gap-1.5">
            <BookOpen className="w-4 h-4 text-cyanpvz-500" />
            {editingId ? `Editing: ${editingId}` : 'Create New Course'}
          </h3>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-[11px] font-bold text-slate-500 hover:underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <input
            required
            disabled={Boolean(editingId)}
            pattern="^[a-z0-9-]+$"
            placeholder="slug-id (e.g. rust-mastery)"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value.toLowerCase() })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-mono disabled:opacity-60"
          />
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold"
          >
            <option value="course">course</option>
            <option value="bundle">bundle (subscription)</option>
            <option value="webinar">webinar</option>
            <option value="kit">kit</option>
          </select>
        </div>

        <input
          required
          placeholder="Course Title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-semibold"
        />

        <div className="grid sm:grid-cols-3 gap-2.5">
          <input
            placeholder="Badge"
            value={form.badge}
            onChange={(e) => setForm({ ...form, badge: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            type="number"
            min={0}
            placeholder="Price (₹)"
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            type="number"
            min={0}
            placeholder="MRP (₹)"
            value={form.mrp}
            onChange={(e) => setForm({ ...form, mrp: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          <input
            placeholder="Duration (e.g. 12 Weeks · Live Zoom/Meet)"
            value={form.duration}
            onChange={(e) => setForm({ ...form, duration: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
          <input
            placeholder="Level (e.g. Beginner to Advanced)"
            value={form.level}
            onChange={(e) => setForm({ ...form, level: e.target.value })}
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
          />
        </div>

        <input
          placeholder="Lesson 01 Free Preview Title"
          value={form.lesson01}
          onChange={(e) => setForm({ ...form, lesson01: e.target.value })}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />

        <textarea
          rows={2}
          placeholder="Short course description"
          value={form.desc}
          onChange={(e) => setForm({ ...form, desc: e.target.value })}
          className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950"
        />

        <label className="flex items-center gap-2 font-bold">
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) => setForm({ ...form, active: e.target.checked })}
          />
          Visible in Store Catalog (Active)
        </label>

        {/* Dynamic Module-Wise Editor */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-amberpvz-500" />
              Course Modules ({form.modules.length})
            </span>
            <button
              type="button"
              onClick={addModule}
              className="px-2.5 py-1 rounded-lg bg-navy-900 dark:bg-cyanpvz-500 text-white dark:text-navy-950 font-bold text-[11px] flex items-center gap-1"
            >
              <Plus className="w-3 h-3" /> Add Module
            </button>
          </div>

          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
            {form.modules.map((mod, mi) => (
              <div
                key={mi}
                className="p-3 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold text-cyanpvz-600 dark:text-cyanpvz-400 shrink-0">
                    M{mi + 1}
                  </span>
                  <input
                    value={mod.title}
                    onChange={(e) => updateModuleTitle(mi, e.target.value)}
                    placeholder="Module title"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-900 font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => removeModule(mi)}
                    className="p-1 text-rose-500 hover:bg-rose-500/10 rounded"
                    title="Remove module"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-1.5 pl-4">
                  {(mod.lessons || []).map((lesson, li) => (
                    <div
                      key={li}
                      className="p-2 rounded-lg bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center gap-1.5">
                        <input
                          value={lesson.title}
                          onChange={(e) => updateLesson(mi, li, 'title', e.target.value)}
                          placeholder="Lesson title"
                          className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-transparent text-[11px]"
                        />
                        <input
                          value={lesson.duration}
                          onChange={(e) => updateLesson(mi, li, 'duration', e.target.value)}
                          placeholder="45 min"
                          className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-transparent text-[11px]"
                        />
                        <select
                          value={lesson.type}
                          onChange={(e) => updateLesson(mi, li, 'type', e.target.value)}
                          className="px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-[10px]"
                        >
                          <option value="video">video</option>
                          <option value="lab">lab</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => removeLesson(mi, li)}
                          className="text-slate-400 hover:text-rose-500"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                      <input
                        value={lesson.summary}
                        onChange={(e) => updateLesson(mi, li, 'summary', e.target.value)}
                        placeholder="Short lesson summary"
                        className="w-full px-2 py-1 rounded border border-slate-200 dark:border-slate-800 bg-transparent text-[10px] text-slate-500"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => addLesson(mi)}
                    className="text-[10px] font-bold text-cyanpvz-600 dark:text-cyanpvz-400 hover:underline"
                  >
                    + Add Lesson
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold"
        >
          {editingId ? 'Save Course & Module Changes' : 'Create Course'}
        </button>
      </form>

      {/* Catalog List */}
      <div className="xl:col-span-6 space-y-3">
        {loadingEdit && (
          <div className="text-xs text-cyanpvz-500 font-bold">Loading module details...</div>
        )}
        {courses.map((c) => (
          <div
            key={c.id}
            className={`card-glass p-4 flex items-start justify-between gap-4 text-xs ${
              editingId === c.id ? 'border-amberpvz-500 ring-1 ring-amberpvz-500/30' : ''
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] text-cyanpvz-600 dark:text-cyanpvz-400">
                  {c.id}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-navy-800 text-[10px] font-bold">
                  {c.category}
                </span>
                {c.active === false && (
                  <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-500 text-[10px] font-bold">
                    Hidden
                  </span>
                )}
              </div>
              <div className="font-extrabold text-sm">{c.title}</div>
              <div className="text-slate-500">
                {formatINR(c.price)} (MRP {formatINR(c.mrp)}) · {c.duration}
              </div>
              <div className="text-[11px] text-slate-400">
                {(c.syllabus || []).length} syllabus modules
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => startEdit(c)}
                className="px-2.5 py-1.5 rounded-lg bg-cyanpvz-500/15 text-cyanpvz-600 dark:text-cyanpvz-400 font-bold flex items-center gap-1"
                title="Edit course & modules"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </button>
              <button
                onClick={() => handleDelete(c.id)}
                className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
