import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  children,
  adminOnly = false,
  requireStaff = false,
  permission = null,
}) {
  const { user, loading, isStaff, isAdmin, hasPermission, openAuthModal } = useAuth();

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
        Verifying your Praviz Campus session...
      </div>
    );
  }

  // Dedicated admin console routes redirect unauthenticated users to /admin-console/login
  if (!user && (requireStaff || adminOnly || permission)) {
    return <Navigate to="/admin-console/login" replace />;
  }

  // Campus routes prompt sign-in / registration
  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="card-glass p-8 space-y-4">
          <div className="h-12 w-12 rounded-2xl bg-cyanpvz-500/15 text-cyanpvz-500 mx-auto flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
            Sign In to Enter Praviz Campus
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Create a free student account or sign in to unlock free interview questions, cheat
            sheets, career tools, and your subscribed courses.
          </p>
          <div className="flex justify-center gap-3 pt-1">
            <button
              onClick={() => openAuthModal('login')}
              className="px-5 py-2.5 rounded-xl bg-navy-900 dark:bg-white/10 text-white text-xs font-bold"
            >
              Sign In
            </button>
            <button
              onClick={() => openAuthModal('register')}
              className="px-5 py-2.5 rounded-xl bg-amberpvz-500 hover:bg-amberpvz-400 text-navy-950 text-xs font-extrabold"
            >
              Register Free
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (adminOnly && !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="card-glass p-8 space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
            Super Admin Only
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your role (<strong>{user.role}</strong>) does not have permission for this section.
          </p>
        </div>
      </div>
    );
  }

  if (requireStaff && !isStaff) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="card-glass p-8 space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
            Staff Access Required
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Account <strong>{user.email}</strong> has student role. Use an authorized staff
            account at <code>/admin-console/login</code>.
          </p>
        </div>
      </div>
    );
  }

  if (permission && !hasPermission(permission)) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="card-glass p-8 space-y-3">
          <ShieldAlert className="w-10 h-10 text-amberpvz-500 mx-auto" />
          <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">
            Permission Restricted
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your role (<strong>{user.role}</strong>) lacks the <code>{permission}</code> permission.
          </p>
        </div>
      </div>
    );
  }

  return children;
}
