import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Lock, Mail, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../utils/format';

export default function AdminLoginPage() {
  const { login, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      if (!user.is_staff) {
        logout();
        showToast('This portal is restricted to staff & admin roles.', 'error');
        return;
      }
      showToast(`Signed in as ${user.name} (${user.role})`);
      navigate('/admin-console');
    } catch (err) {
      showToast(extractErrorMessage(err, 'Invalid staff credentials.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-navy-950 text-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="h-14 w-14 rounded-2xl bg-amberpvz-500/15 border border-amberpvz-400/40 text-amberpvz-400 mx-auto flex items-center justify-center">
            <Shield className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-white">Praviz Admin Console</h1>
          <p className="text-xs text-slate-400">
            Separate Role-Based Access Control (RBAC) Staff Portal
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-navy-900 border border-slate-700/70 rounded-3xl p-6 space-y-4 shadow-2xl"
        >
          <div className="space-y-1 text-xs">
            <label className="font-bold text-slate-300">Staff Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@praviztechnologies.in"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-navy-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amberpvz-500"
              />
            </div>
          </div>

          <div className="space-y-1 text-xs">
            <label className="font-bold text-slate-300">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-navy-950 border border-slate-700 text-xs text-white focus:outline-none focus:ring-2 focus:ring-amberpvz-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 disabled:opacity-60 text-navy-950 font-extrabold text-xs transition"
          >
            {busy ? 'Verifying RBAC Role...' : 'Sign In to Admin Console'}
          </button>

          <div className="p-3 rounded-xl bg-navy-950 border border-slate-800 text-[11px] text-slate-400 space-y-1">
            <div className="font-bold text-slate-300">RBAC Staff Roles (Dev Seed Password: Staff@2026):</div>
            <div>• Mentor: <code className="font-mono text-cyanpvz-400">mentor@praviztechnologies.in</code></div>
            <div>• Editor: <code className="font-mono text-cyanpvz-400">editor@praviztechnologies.in</code></div>
            <div>• Finance: <code className="font-mono text-cyanpvz-400">finance@praviztechnologies.in</code></div>
            <div>• Super Admin: configured in <code>backend/.env</code></div>
          </div>
        </form>

        <div className="text-center">
          <Link
            to="/"
            className="text-xs font-bold text-slate-400 hover:text-cyanpvz-400 inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Public Website
          </Link>
        </div>
      </div>
    </div>
  );
}
