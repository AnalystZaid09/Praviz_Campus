import React, { useEffect, useState } from 'react';
import { Copy, CheckCircle2, BookOpen, Map, FolderGit2, HelpCircle, FileText, Download } from 'lucide-react';
import { mediaAPI, mediaUrl, progressAPI, resourcesAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const TABS = [
  { id: 'cheatsheets', label: 'Cheat Sheets', Icon: BookOpen },
  { id: 'roadmaps', label: 'Roadmaps', Icon: Map },
  { id: 'projects', label: 'Project Blueprints', Icon: FolderGit2 },
  { id: 'brochures', label: 'Brochures (PDF)', Icon: FileText },
  { id: 'faqs', label: 'FAQs', Icon: HelpCircle },
];

export default function ResourcesPage() {
  const { user, refreshUser, openAuthModal } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState('cheatsheets');
  const [data, setData] = useState(null);
  const [brochures, setBrochures] = useState([]);
  const [topic, setTopic] = useState('SQL');
  const [track, setTrack] = useState('data-analyst');
  const [roadmapDone, setRoadmapDone] = useState({});

  useEffect(() => {
    resourcesAPI.all().then((d) => setData(d.resources)).catch(() => {});
    mediaAPI.list('brochure').then((d) => setBrochures(d.files || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.roadmap_done) setRoadmapDone(user.roadmap_done);
  }, [user]);

  const handleCopy = (code, key) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast('Snippet copied!');
    if (user) {
      progressAPI
        .awardXP({ amount: 15, reason_key: `cheat-${key}`, badge_name: 'Code Collector' })
        .then((res) => {
          if (res.awarded) {
            showToast('+15 XP earned for copying cheat sheet!');
            refreshUser();
          }
        })
        .catch(() => {});
    }
  };

  const handleToggleStep = async (stepId) => {
    if (!user) {
      showToast('Sign in to save roadmap progress & earn +20 XP!', 'info');
      openAuthModal('login');
      return;
    }
    const nextVal = !roadmapDone[stepId];
    setRoadmapDone((prev) => ({ ...prev, [stepId]: nextVal }));
    try {
      const res = await progressAPI.toggleRoadmap({ step_id: stepId, done: nextVal });
      setRoadmapDone(res.roadmap_done || {});
      if (res.xp_event?.awarded) showToast('+20 XP earned! Step completed.');
      await refreshUser();
    } catch {
      showToast('Could not save roadmap step.', 'error');
    }
  };

  const cheats = data?.cheatsheets || {};
  const cheatTopics = Object.keys(cheats);
  const roadmaps = data?.roadmaps || {};
  const currentRoadmap = roadmaps[track];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
          Free Student Vault
        </span>
        <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
          Cheat Sheets, Roadmaps &amp; Project Blueprints
        </h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              tab === id
                ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {!data ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading resources from MongoDB...</div>
      ) : tab === 'cheatsheets' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {cheatTopics.map((t) => (
              <button
                key={t}
                onClick={() => setTopic(t)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                  topic === t
                    ? 'bg-amberpvz-500 text-navy-950'
                    : 'bg-slate-200/70 dark:bg-navy-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            {(cheats[topic] || []).map((item, idx) => (
              <div key={idx} className="card-glass p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                  <button
                    onClick={() => handleCopy(item.code, `${topic}-${idx}`)}
                    className="px-2.5 py-1.5 rounded-lg bg-navy-900 dark:bg-white/10 text-white text-[11px] font-bold flex items-center gap-1 shrink-0"
                  >
                    <Copy className="w-3 h-3" /> Copy
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-navy-950 text-cyanpvz-400 text-[11px] font-mono overflow-x-auto leading-relaxed">
                  {item.code}
                </pre>
              </div>
            ))}
          </div>
        </div>
      ) : tab === 'roadmaps' ? (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {Object.entries(roadmaps).map(([key, rm]) => (
              <button
                key={key}
                onClick={() => setTrack(key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                  track === key
                    ? 'bg-amberpvz-500 text-navy-950'
                    : 'bg-slate-200/70 dark:bg-navy-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {rm.label || key}
              </button>
            ))}
          </div>
          {currentRoadmap && (
            <div className="space-y-3">
              {currentRoadmap.steps.map((step) => {
                const checked = Boolean(roadmapDone[step.id]);
                return (
                  <button
                    key={step.id}
                    onClick={() => handleToggleStep(step.id)}
                    className={`w-full text-left card-glass p-4 flex items-start gap-3 transition ${
                      checked ? 'border-emerald-500/60 bg-emerald-50/40 dark:bg-emerald-500/10' : ''
                    }`}
                  >
                    <CheckCircle2
                      className={`w-5 h-5 shrink-0 mt-0.5 ${
                        checked ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                    <div className="space-y-0.5">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-cyanpvz-600 dark:text-cyanpvz-400">
                        {step.phase}
                      </div>
                      <div className="font-extrabold text-sm text-navy-900 dark:text-white">
                        {step.title}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300">{step.detail}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : tab === 'projects' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(data.projects || []).map((p, idx) => (
            <div key={idx} className="card-glass p-5 space-y-3">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-navy-900 text-cyanpvz-400">
                {p.level}
              </span>
              <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">{p.title}</h3>
              <div className="flex flex-wrap gap-1.5">
                {p.stack.map((s) => (
                  <span
                    key={s}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300"
                  >
                    {s}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                <strong>KPIs:</strong> {p.kpis}
              </p>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                {p.outcome}
              </p>
            </div>
          ))}
        </div>
      ) : tab === 'brochures' ? (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {brochures.length === 0 ? (
            <div className="col-span-full card-glass p-12 text-center text-xs text-slate-500">
              No brochure PDFs uploaded yet. Admins can upload brochures from Admin CMS → Media Vault.
            </div>
          ) : (
            brochures.map((b) => (
              <div key={b.id} className="card-glass p-5 space-y-3 text-xs">
                <div className="h-12 w-12 rounded-xl bg-navy-900 text-cyanpvz-400 flex items-center justify-center">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="space-y-0.5">
                  <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">{b.title}</h3>
                  <p className="text-slate-500">{Math.max(1, Math.round(b.size_bytes / 1024))} KB · PDF</p>
                </div>
                <a
                  href={`${mediaUrl(b.url)}?download=true`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold"
                >
                  <Download className="w-3.5 h-3.5" /> Download PDF
                </a>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3 max-w-3xl">
          {(data.faqs || []).map((f, idx) => (
            <div key={idx} className="card-glass p-5 space-y-1.5">
              <h3 className="font-extrabold text-sm text-navy-900 dark:text-white">{f.q}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
