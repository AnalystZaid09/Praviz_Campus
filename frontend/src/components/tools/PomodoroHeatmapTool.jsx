import React, { useEffect, useRef, useState } from 'react';
import { Timer, Play, Pause, RotateCcw, Flame, CheckCircle2 } from 'lucide-react';
import { careerAPI } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../utils/format';

const MODES = [
  { id: 'focus', label: '25m Focus', minutes: 25 },
  { id: 'short', label: '5m Break', minutes: 5 },
  { id: 'deep', label: '50m Deep', minutes: 50 },
];

const HEAT_COLORS = [
  'bg-slate-200 dark:bg-navy-800',
  'bg-cyanpvz-400/40',
  'bg-cyanpvz-500/70',
  'bg-cyanpvz-500',
  'bg-amberpvz-500',
];

export default function PomodoroHeatmapTool() {
  const { user, refreshUser, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState(MODES[0]);
  const [secondsLeft, setSecondsLeft] = useState(MODES[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [label, setLabel] = useState('SQL & DSA Prep');
  const [focusStats, setFocusStats] = useState({
    heatmap: [],
    streak_days: 0,
    total_minutes: 0,
    sessions_count: 0,
    sessions: [],
  });
  const intervalRef = useRef(null);

  const loadFocus = () => {
    if (!user) return;
    careerAPI
      .getFocus()
      .then((d) => setFocusStats(d))
      .catch(() => {});
  };

  useEffect(() => {
    loadFocus();
  }, [user]);

  useEffect(() => {
    if (!running) {
      clearInterval(intervalRef.current);
      return undefined;
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(intervalRef.current);
          setRunning(false);
          logCompletedSession(mode.minutes);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(intervalRef.current);
  }, [running, mode]);

  const switchMode = (m) => {
    setRunning(false);
    setMode(m);
    setSecondsLeft(m.minutes * 60);
  };

  const logCompletedSession = async (mins) => {
    if (!user) {
      showToast('Sign in to save your streak & heatmap in MongoDB!', 'info');
      openAuthModal('login');
      return;
    }
    try {
      const res = await careerAPI.logFocus({
        minutes: mins,
        label: label.trim() || 'Deep Prep Session',
      });
      setFocusStats(res);
      showToast(
        res.xp_awarded
          ? `Logged ${mins}m! +20 Daily Focus XP earned.`
          : `Logged ${mins}m focus session!`
      );
      refreshUser();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="card-glass p-6 space-y-5 text-center">
        <div className="flex items-center justify-center gap-2 text-navy-900 dark:text-white font-extrabold text-lg">
          <Timer className="w-5 h-5 text-cyanpvz-500" /> Pomodoro Focus Timer
        </div>

        <div className="flex justify-center gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => switchMode(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                mode.id === m.id
                  ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                  : 'bg-slate-100 dark:bg-navy-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="text-6xl font-mono font-extrabold tracking-tight text-navy-900 dark:text-cyanpvz-400 py-4">
          {mm}:{ss}
        </div>

        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="What are you studying?"
          className="w-full max-w-xs mx-auto block px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs text-center"
        />

        <div className="flex justify-center gap-2">
          <button
            onClick={() => setRunning((r) => !r)}
            className="px-6 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 font-extrabold text-xs flex items-center gap-1.5"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {running ? 'Pause' : 'Start'}
          </button>
          <button
            onClick={() => {
              setRunning(false);
              setSecondsLeft(mode.minutes * 60);
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-navy-800 text-xs font-bold flex items-center gap-1"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
          <button
            onClick={() => logCompletedSession(mode.minutes)}
            className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
          >
            <CheckCircle2 className="w-4 h-4" /> Log {mode.minutes}m
          </button>
        </div>
      </div>

      <div className="card-glass p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-base text-navy-900 dark:text-white flex items-center gap-1.5">
            <Flame className="w-5 h-5 text-amberpvz-500" /> 28-Day Streak Heatmap
          </h3>
          <span className="text-xs font-extrabold text-amberpvz-600 dark:text-amberpvz-400">
            {focusStats.streak_days} Day Streak
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
            <div className="font-extrabold text-base">{focusStats.total_minutes}</div>
            <div className="text-[10px] text-slate-500">Total Mins</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
            <div className="font-extrabold text-base">{focusStats.sessions_count}</div>
            <div className="text-[10px] text-slate-500">Sessions</div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-200 dark:border-slate-800">
            <div className="font-extrabold text-base">{focusStats.streak_days}d</div>
            <div className="text-[10px] text-slate-500">Active Streak</div>
          </div>
        </div>

        {!user ? (
          <p className="text-xs text-slate-500 text-center py-8">
            Sign in to view and sync your 28-day focus heatmap in MongoDB.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-7 gap-2">
              {(focusStats.heatmap || []).map((day) => (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.minutes} mins`}
                  className={`aspect-square rounded-lg ${HEAT_COLORS[day.level] || HEAT_COLORS[0]} flex items-center justify-center text-[9px] font-bold text-navy-950/70 dark:text-white/70`}
                >
                  {day.date.slice(-2)}
                </div>
              ))}
            </div>
            <div className="flex items-center justify-end gap-1.5 text-[10px] text-slate-500">
              <span>Less</span>
              {HEAT_COLORS.map((cls, i) => (
                <span key={i} className={`w-3 h-3 rounded ${cls}`} />
              ))}
              <span>More</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
