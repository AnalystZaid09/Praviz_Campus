import React, { useEffect, useState } from 'react';
import { ShieldCheck, Users } from 'lucide-react';
import { usersAPI } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage, formatDate } from '../../utils/format';

const ROLE_OPTIONS = [
  'student',
  'mentor',
  'content_editor',
  'finance_manager',
  'super_admin',
];

const ROLE_BADGE = {
  super_admin: 'bg-amberpvz-500/20 text-amberpvz-600 dark:text-amberpvz-400',
  admin: 'bg-amberpvz-500/20 text-amberpvz-600 dark:text-amberpvz-400',
  content_editor: 'bg-cyanpvz-500/20 text-cyanpvz-600 dark:text-cyanpvz-400',
  finance_manager: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400',
  mentor: 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300',
  student: 'bg-slate-200 dark:bg-navy-800 text-slate-700 dark:text-slate-300',
};

export default function UsersRbacAdminTab() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);

  const load = () => {
    usersAPI.list().then((d) => setUsers(d.users || [])).catch(() => {});
    usersAPI.roles().then((d) => setRoles(d.roles || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleRoleChange = async (userId, newRole) => {
    try {
      await usersAPI.updateRole(userId, newRole);
      showToast(`Updated role to "${newRole}"`);
      load();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Role change rejected.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Role Permissions Reference Matrix */}
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {roles.map((r) => (
          <div key={r.role} className="card-glass p-4 space-y-2 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyanpvz-500" />
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${ROLE_BADGE[r.role] || ROLE_BADGE.student}`}>
                {r.role}
              </span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 text-[11px]">{r.description}</p>
            <div className="flex flex-wrap gap-1 pt-1">
              {r.permissions.length === 0 ? (
                <span className="text-[10px] text-slate-400">No admin permissions</span>
              ) : (
                r.permissions.map((p) => (
                  <span
                    key={p}
                    className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-navy-800 text-slate-700 dark:text-slate-300"
                  >
                    {p}
                  </span>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Users Role Table */}
      <div className="card-glass overflow-x-auto">
        <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2 text-sm font-extrabold">
          <Users className="w-4 h-4 text-amberpvz-500" /> All Accounts ({users.length})
        </div>
        <table className="w-full text-xs">
          <thead className="bg-navy-900 text-white text-left">
            <tr>
              <th className="p-3.5">User</th>
              <th className="p-3.5">Email</th>
              <th className="p-3.5">Enrolled</th>
              <th className="p-3.5">Joined</th>
              <th className="p-3.5">Assign Role (RBAC)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {users.map((u) => {
              const currentRole = u.role === 'admin' ? 'super_admin' : u.role;
              return (
                <tr key={u.id}>
                  <td className="p-3.5 font-bold">{u.name}</td>
                  <td className="p-3.5 text-slate-500 font-mono text-[11px]">{u.email}</td>
                  <td className="p-3.5">{(u.entitled_ids || []).length} courses</td>
                  <td className="p-3.5 text-slate-500">{formatDate(u.created_at)}</td>
                  <td className="p-3.5">
                    <select
                      value={currentRole}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 font-bold text-[11px]"
                    >
                      {ROLE_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
