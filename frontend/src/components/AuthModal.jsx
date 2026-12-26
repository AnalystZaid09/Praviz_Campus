import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Lock, Mail, User, GraduationCap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/format';

export default function AuthModal() {
  const { authModalOpen, setAuthModalOpen, authModalTab, setAuthModalTab, login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', college: '' });
  const [busy, setBusy] = useState(false);

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      let u;
      if (authModalTab === 'login') {
        u = await login(form.email, form.password);
        showToast(`Welcome back, ${u.name}!`);
      } else {
        u = await register(form);
        showToast(`Account created! Welcome to Praviz Campus, ${u.name}.`);
      }
      setForm({ name: '', email: '', password: '', college: '' });
      navigate('/campus');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Authentication failed.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-navy-950/75 backdrop-blur-sm" onClick={() => setAuthModalOpen(false)} />
      <div className="relative w-full max-w-md bg-white dark:bg-navy-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        <div className="bg-navy-900 text-white p-5 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-widest text-cyanpvz-400">
              Praviz Campus Account
            </span>
            <h3 className="font-extrabold text-lg">
              {authModalTab === 'login' ? 'Sign In to Continue' : 'Create Student Account'}
            </h3>
          </div>
          <button onClick={() => setAuthModalOpen(false)} className="p-1.5 rounded-lg hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-navy-950">
            {['login', 'register'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAuthModalTab(tab)}
                className={`py-2 rounded-lg text-xs font-extrabold transition ${
                  authModalTab === tab
                    ? 'bg-navy-900 text-white dark:bg-cyanpvz-500 dark:text-navy-950'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {tab === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {authModalTab === 'register' && (
              <>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    required
                    minLength={2}
                    placeholder="Full Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
                  />
                </div>
                <div className="relative">
                  <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    placeholder="College / University (optional)"
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                required
                type="email"
                placeholder="Email address"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                required
                type="password"
                minLength={authModalTab === 'register' ? 6 : 1}
                placeholder="Password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 text-xs focus:outline-none focus:ring-2 focus:ring-cyanpvz-500"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 disabled:opacity-60 text-navy-950 font-extrabold text-xs transition"
            >
              {busy ? 'Please wait...' : authModalTab === 'login' ? 'Sign In' : 'Create Free Account'}
            </button>
          </form>

          {authModalTab === 'login' && (
            <div className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-navy-950 rounded-xl p-3 border border-slate-200 dark:border-slate-800 space-y-1">
              <p className="font-bold text-slate-700 dark:text-slate-300">Demo Seeded Accounts:</p>
              <p>Student: <code className="font-mono">aarav@campus.demo</code> / <code className="font-mono">Student@2026</code></p>
              <p>Admin: configured via <code className="font-mono">DEFAULT_ADMIN_EMAIL</code> in backend <code>.env</code></p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
