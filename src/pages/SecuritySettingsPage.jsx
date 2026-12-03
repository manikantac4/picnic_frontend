import { useEffect, useState } from 'react';
import { KeyRound, Save, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { api } from '../api/client';

export default function SecuritySettingsPage({ admin, settings, onSettingsUpdated, onAdminUpdated, notify }) {
  const [eventForm, setEventForm] = useState({
    eventName: settings?.eventName || 'Grand Picnic Party',
    eventDate: settings?.eventDate || '',
    location: settings?.location || '',
    perPersonFee: settings?.perPersonFee ?? 500,
    currencySymbol: settings?.currencySymbol || '₹',
    targetMembers: settings?.targetMembers ?? 60,
    syncUnpaidMemberFees: false,
    foodBudget: settings?.categoryBudgets?.food ?? 15000,
    transportBudget: settings?.categoryBudgets?.transport ?? 9000,
    thingsBudget: settings?.categoryBudgets?.things ?? 6000,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const [admins, setAdmins] = useState([]);
  const [logs, setLogs] = useState([]);
  const [newAdmin, setNewAdmin] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'admin',
  });
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  const loadSecurityData = async () => {
    try {
      const [adminsRes, logsRes] = await Promise.all([
        api.get('/auth/admins'),
        api.get('/auth/audit-logs?limit=40'),
      ]);
      setAdmins(adminsRes.admins || []);
      setLogs(logsRes.logs || []);
    } catch (err) {
      notify(err.message || 'Failed to load security center', 'error');
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/auth/admins'), api.get('/auth/audit-logs?limit=40')])
      .then(([adminsRes, logsRes]) => {
        if (!active) return;
        setAdmins(adminsRes.admins || []);
        setLogs(logsRes.logs || []);
      })
      .catch((err) => {
        if (active) notify(err.message || 'Failed to load security center', 'error');
      });
    return () => {
      active = false;
    };
  }, [notify]);

  async function handleSaveSettings(e) {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.patch('/dashboard/settings', {
        eventName: eventForm.eventName,
        eventDate: eventForm.eventDate,
        location: eventForm.location,
        perPersonFee: Number(eventForm.perPersonFee),
        currencySymbol: eventForm.currencySymbol,
        targetMembers: Number(eventForm.targetMembers),
        syncUnpaidMemberFees: Boolean(eventForm.syncUnpaidMemberFees),
        categoryBudgets: {
          food: Number(eventForm.foodBudget),
          transport: Number(eventForm.transportBudget),
          things: Number(eventForm.thingsBudget),
        },
      });
      onSettingsUpdated(res);
      notify('Picnic settings & budgets updated', 'success');
      loadSecurityData();
    } catch (err) {
      notify(err.message || 'Could not update settings', 'error');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      notify('New passwords do not match', 'error');
      return;
    }
    setSavingPwd(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      onAdminUpdated({ ...admin, isDefaultPassword: false });
      notify('Password updated and active sessions rotated', 'success');
      loadSecurityData();
    } catch (err) {
      notify(err.message || 'Password update failed', 'error');
    } finally {
      setSavingPwd(false);
    }
  }

  async function handleCreateAdmin(e) {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      await api.post('/auth/admins', newAdmin);
      setNewAdmin({ username: '', displayName: '', password: '', role: 'admin' });
      notify('New admin account created', 'success');
      loadSecurityData();
    } catch (err) {
      notify(err.message || 'Could not create admin', 'error');
    } finally {
      setCreatingAdmin(false);
    }
  }

  async function handleDeleteAdmin(id, username) {
    if (!window.confirm(`Remove admin "${username}"?`)) return;
    try {
      await api.del(`/auth/admins/${id}`);
      notify(`Removed admin @${username}`, 'success');
      loadSecurityData();
    } catch (err) {
      notify(err.message || 'Could not remove admin', 'error');
    }
  }

  async function handleRevokeOtherSessions() {
    try {
      const res = await api.post('/auth/revoke-other-sessions', {});
      notify(`Revoked ${res.revokedCount} other session(s)`, 'success');
      loadSecurityData();
    } catch (err) {
      notify(err.message || 'Session revocation failed', 'error');
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Picnic Settings &amp; Admin Security
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Edit per-person fee, category budgets, admin passwords, and inspect security logs
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Event & Budget Config */}
        <div className="bg-white border border-emerald-100 rounded-2xl p-5 sm:p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900 mb-4">Event &amp; Budget Configuration</h2>
          <form onSubmit={handleSaveSettings} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Picnic Event Name</label>
              <input
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                value={eventForm.eventName}
                onChange={(e) => setEventForm({ ...eventForm, eventName: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Event Date</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  type="date"
                  value={eventForm.eventDate}
                  onChange={(e) => setEventForm({ ...eventForm, eventDate: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Location</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Per Person Fee</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                  type="number"
                  min="0"
                  value={eventForm.perPersonFee}
                  onChange={(e) => setEventForm({ ...eventForm, perPersonFee: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Currency</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                  maxLength={5}
                  value={eventForm.currencySymbol}
                  onChange={(e) => setEventForm({ ...eventForm, currencySymbol: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Target Students</label>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                  type="number"
                  min="1"
                  value={eventForm.targetMembers}
                  onChange={(e) => setEventForm({ ...eventForm, targetMembers: e.target.value })}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={eventForm.syncUnpaidMemberFees}
                onChange={(e) =>
                  setEventForm({ ...eventForm, syncUnpaidMemberFees: e.target.checked })
                }
                className="w-4 h-4 rounded border-slate-300 text-emerald-600"
              />
              Also update all currently unpaid students to this per-person fee
            </label>

            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Category Budget Caps
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Food</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    type="number"
                    min="0"
                    value={eventForm.foodBudget}
                    onChange={(e) => setEventForm({ ...eventForm, foodBudget: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Transport</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    type="number"
                    min="0"
                    value={eventForm.transportBudget}
                    onChange={(e) => setEventForm({ ...eventForm, transportBudget: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Things</label>
                  <input
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono text-slate-900 focus:border-emerald-600 focus:outline-none"
                    type="number"
                    min="0"
                    value={eventForm.thingsBudget}
                    onChange={(e) => setEventForm({ ...eventForm, thingsBudget: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 shadow-sm transition disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {savingSettings ? 'Saving...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* Account Security */}
        <div className="bg-white border border-emerald-100 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-lg font-extrabold text-slate-900">Account Security</h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" /> Scrypt + JWT Rotation
            </span>
          </div>

          <form onSubmit={handleChangePassword} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Current Password</label>
              <input
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                type="password"
                required
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                New Strong Password (8+ chars, upper/lower/number/symbol)
              </label>
              <input
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                type="password"
                required
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Confirm New Password
              </label>
              <input
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-600 focus:outline-none"
                type="password"
                required
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              />
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="submit"
                disabled={savingPwd}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 shadow-sm transition disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4" /> {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
              <button
                type="button"
                onClick={handleRevokeOtherSessions}
                className="inline-flex items-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm px-4 py-2.5 shadow-sm transition"
              >
                Sign Out Other Devices
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Co-Admin Accounts */}
      <div className="bg-white border border-emerald-100 rounded-2xl p-5 sm:p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900 mb-4">Authorized Admin Accounts</h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="space-y-2.5">
            {admins.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 bg-slate-50/60"
              >
                <div className="min-w-0">
                  <div className="font-bold text-sm text-slate-900 truncate">
                    {a.displayName} <span className="text-slate-400 font-normal">@{a.username}</span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Role: {a.role} · Last login:{' '}
                    {a.lastLoginAt ? new Date(a.lastLoginAt).toLocaleString() : 'Never'}
                  </div>
                </div>
                {admin.role === 'superadmin' && a.id !== admin.id && (
                  <button
                    type="button"
                    onClick={() => handleDeleteAdmin(a.id, a.username)}
                    className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-100"
                    aria-label={`Remove ${a.username}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {admin.role === 'superadmin' && (
            <form
              onSubmit={handleCreateAdmin}
              className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
            >
              <div className="text-sm font-extrabold text-slate-800">Add Co-Admin</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  placeholder="Username"
                  required
                  value={newAdmin.username}
                  onChange={(e) => setNewAdmin({ ...newAdmin, username: e.target.value })}
                />
                <input
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  placeholder="Display Name"
                  required
                  value={newAdmin.displayName}
                  onChange={(e) => setNewAdmin({ ...newAdmin, displayName: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-emerald-600 focus:outline-none"
                  type="password"
                  placeholder="Strong Password"
                  required
                  value={newAdmin.password}
                  onChange={(e) => setNewAdmin({ ...newAdmin, password: e.target.value })}
                />
                <select
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold focus:border-emerald-600 focus:outline-none"
                  value={newAdmin.role}
                  onChange={(e) => setNewAdmin({ ...newAdmin, role: e.target.value })}
                >
                  <option value="admin">Admin</option>
                  <option value="superadmin">Superadmin</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={creatingAdmin}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 shadow-sm transition disabled:opacity-50"
              >
                <UserPlus className="w-4 h-4" /> {creatingAdmin ? 'Adding...' : 'Create Admin'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Audit Log */}
      <div className="bg-white border border-emerald-100 rounded-2xl p-5 sm:p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-slate-900 mb-3">Security &amp; Activity Audit Trail</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-3">Time</th>
                <th className="py-3 px-3">Admin</th>
                <th className="py-3 px-3">Action</th>
                <th className="py-3 px-3">Summary</th>
                <th className="py-3 px-3">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-3 font-bold text-slate-800">@{log.adminUsername}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-bold">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-700">{log.summary}</td>
                  <td className="py-2.5 px-3 font-mono text-xs text-slate-400">{log.ip || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
