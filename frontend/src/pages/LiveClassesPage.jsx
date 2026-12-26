import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Video, Calendar, Clock, Copy, Lock, ExternalLink, User } from 'lucide-react';
import { classesAPI } from '../api/client';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/format';

function formatSchedule(iso) {
  if (!iso) return 'TBA';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return iso;
  }
}

export default function LiveClassesPage() {
  const { showToast } = useToast();
  const [classes, setClasses] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);

  useEffect(() => {
    classesAPI
      .list()
      .then((d) => setClasses(d.classes || []))
      .catch(() => showToast('Failed to load online class schedule.', 'error'))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleJoin = async (cls) => {
    setJoiningId(cls.id);
    try {
      const res = await classesAPI.join(cls.id);
      window.open(res.meeting_url, '_blank', 'noopener,noreferrer');
      showToast(`Opening ${res.platform === 'zoom' ? 'Zoom Meeting' : 'Google Meet'}...`);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Could not join class.'), 'error');
    } finally {
      setJoiningId(null);
    }
  };

  const filtered = classes.filter((c) => {
    if (filter === 'free') return c.course_id === 'free';
    if (filter === 'mine') return c.has_access && c.course_id !== 'free';
    if (filter === 'upcoming') return c.status === 'live' || c.status === 'scheduled';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="space-y-2">
        <span className="text-[11px] font-extrabold uppercase tracking-widest text-cyanpvz-600 dark:text-cyanpvz-400">
          100% Online Live Campus
        </span>
        <h1 className="text-3xl font-extrabold text-navy-900 dark:text-white">
          Live Class Schedule (Zoom &amp; Google Meet)
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Join live sessions directly from here. Paid course meeting links unlock strictly for
          enrolled/subscribed students.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: 'All Classes' },
          { id: 'upcoming', label: 'Live & Upcoming' },
          { id: 'free', label: 'Free Open Sessions' },
          { id: 'mine', label: 'My Enrolled Classes' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition ${
              filter === f.id
                ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                : 'bg-white dark:bg-navy-900 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading class schedule...</div>
      ) : filtered.length === 0 ? (
        <div className="card-glass p-12 text-center text-xs text-slate-500">
          No online classes match this filter right now.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((cls) => {
            const isZoom = cls.platform === 'zoom';
            const isLive = cls.status === 'live';
            const isCancelled = cls.status === 'cancelled';
            const isCompleted = cls.status === 'completed';

            return (
              <div
                key={cls.id}
                className={`card-glass p-5 flex flex-col justify-between gap-4 ${
                  isLive ? 'border-rose-500/60 ring-1 ring-rose-500/30' : ''
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold uppercase">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                        isZoom
                          ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <Video className="w-3 h-3" />
                      {isZoom ? 'Zoom Meeting' : 'Google Meet'}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        isLive
                          ? 'bg-rose-500 text-white animate-pulse'
                          : isCancelled
                          ? 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                          : isCompleted
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-amberpvz-500/15 text-amberpvz-600 dark:text-amberpvz-400'
                      }`}
                    >
                      {isLive ? '● LIVE NOW' : cls.status}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-base text-navy-900 dark:text-white leading-snug">
                    {cls.title}
                  </h3>

                  <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-cyanpvz-500" />
                      <span className="font-semibold">{formatSchedule(cls.scheduled_at)} IST</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amberpvz-500" />
                      <span>{cls.duration_minutes} minutes</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>Mentor: {cls.mentor_name}</span>
                    </div>
                  </div>

                  {cls.notes && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{cls.notes}</p>
                  )}

                  {cls.has_access && cls.passcode && (
                    <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                      <span>
                        Passcode: <code className="font-mono font-extrabold">{cls.passcode}</code>
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(cls.passcode).catch(() => {});
                          showToast('Passcode copied!');
                        }}
                        className="text-cyanpvz-600 dark:text-cyanpvz-400 font-bold flex items-center gap-1 text-[11px]"
                      >
                        <Copy className="w-3 h-3" /> Copy
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  {isCancelled ? (
                    <div className="w-full py-2.5 rounded-xl bg-slate-200 dark:bg-navy-800 text-slate-500 text-center text-xs font-bold">
                      Class Cancelled
                    </div>
                  ) : isCompleted ? (
                    <div className="w-full py-2.5 rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-center text-xs font-bold">
                      Session Completed
                    </div>
                  ) : cls.has_access ? (
                    <button
                      onClick={() => handleJoin(cls)}
                      disabled={joiningId === cls.id}
                      className={`w-full py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition ${
                        isLive
                          ? 'bg-rose-600 hover:bg-rose-500 text-white'
                          : 'bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950'
                      }`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {joiningId === cls.id
                        ? 'Opening...'
                        : `Join ${isZoom ? 'Zoom' : 'Google Meet'}`}
                    </button>
                  ) : (
                    <Link
                      to="/campus/store"
                      className="w-full py-2.5 rounded-xl border border-amberpvz-500/50 text-amberpvz-600 dark:text-amberpvz-400 hover:bg-amberpvz-500/10 font-extrabold text-xs flex items-center justify-center gap-1.5"
                    >
                      <Lock className="w-3.5 h-3.5" /> Enroll to Unlock Link
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
