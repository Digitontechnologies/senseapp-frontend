import { useCallback, useEffect, useState } from 'react';
import { Upload, RefreshCw, UserPlus } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { LoadingScreen, Modal, PageHeader, StatusBadge } from '../../components/ui/Common';
import { CustomSelect } from '../../components/ui/CustomSelect';
import { useToast } from '../../context/ToastContext';

interface SystemSettings {
  companyName: string;
  officialEmail: string;
  contactNumber: string;
  officeAddress: string;
  logoPath?: string | null;
  authorizedSignatory: string;
  signatoryTitle: string;
  emailProvider: 'SMTP' | 'RESEND';
  duplicateLeadWindowDays: number;
}

interface UserItem {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  isActive: boolean;
}

interface EmailLogItem {
  id: string;
  recipient: string;
  subject?: string | null;
  templateName: string;
  status: string;
  errorMessage?: string | null;
  retryCount: number;
  createdAt: string;
}

export function AdminSettingsPage() {
  const { showSuccess, showError } = useToast();
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [users, setUsers] = useState<UserItem[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', role: 'TELECALLER', phone: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, uRes, lRes] = await Promise.all([
        api.get('/settings'),
        api.get('/settings/users'),
        api.get('/settings/email-logs'),
      ]);
      setSettings(sRes.data.settings);
      setUsers(uRes.data.users || []);
      setEmailLogs(lRes.data.logs || []);
    } catch (err) {
      showError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    try {
      await api.put('/settings', {
        ...settings,
        duplicateLeadWindowDays: Number(settings.duplicateLeadWindowDays),
      });
      showSuccess('System settings saved');
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleLogoUpload = async (file?: File) => {
    if (!file) return;
    try {
      const fd = new FormData();
      fd.append('logo', file);
      const res = await api.post('/settings/logo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSettings(res.data.settings);
      showSuccess('Company logo updated');
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/settings/users', newUser);
      showSuccess('Staff user created');
      setUserModalOpen(false);
      setNewUser({ name: '', email: '', password: '', role: 'TELECALLER', phone: '' });
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const toggleUser = async (id: string) => {
    try {
      await api.patch(`/settings/users/${id}/toggle`);
      showSuccess('User status updated');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  const retryEmail = async (id: string) => {
    try {
      await api.post(`/settings/email-logs/${id}/retry`);
      showSuccess('Email retry triggered');
      load();
    } catch (err) {
      showError(getErrorMessage(err));
    }
  };

  if (loading || !settings) return <LoadingScreen />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Admin Settings"
        subtitle="Configure company branding, email delivery, staff users, and duplicate lead rules."
      />

      {/* Company Profile & Email Settings */}
      <form onSubmit={handleSaveSettings} className="dark-glass-card rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
          <h2 className="text-base font-semibold text-slate-900">Company Profile, Branding & Email</h2>
          <label className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-medium text-slate-200 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5 text-[#C6F432]" /> Upload Logo
            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleLogoUpload(e.target.files?.[0])} />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
            <input
              value={settings.companyName}
              onChange={(e) => setSettings({ ...settings, companyName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Official Email</label>
            <input
              type="email"
              value={settings.officialEmail}
              onChange={(e) => setSettings({ ...settings, officialEmail: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Contact Number</label>
            <input
              value={settings.contactNumber}
              onChange={(e) => setSettings({ ...settings, contactNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Office Address</label>
            <input
              value={settings.officeAddress}
              onChange={(e) => setSettings({ ...settings, officeAddress: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Authorized Signatory</label>
            <input
              value={settings.authorizedSignatory}
              onChange={(e) => setSettings({ ...settings, authorizedSignatory: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Signatory Title</label>
            <input
              value={settings.signatoryTitle}
              onChange={(e) => setSettings({ ...settings, signatoryTitle: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email Provider</label>
            <CustomSelect
              value={settings.emailProvider}
              onChange={(val) => setSettings({ ...settings, emailProvider: val as 'SMTP' | 'RESEND' })}
              options={[
                { value: 'SMTP', label: 'SMTP' },
                { value: 'RESEND', label: 'Resend API' },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Duplicate Lead Window (Days)</label>
            <input
              type="number"
              min={1}
              max={365}
              value={settings.duplicateLeadWindowDays}
              onChange={(e) => setSettings({ ...settings, duplicateLeadWindowDays: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <button
          type="submit"
          className="bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold px-5 py-2.5 rounded-xl shadow-[0_6px_20px_rgba(198,244,50,0.22)] transition-colors"
        >
          Save Settings
        </button>
      </form>

      {/* User Management */}
      <div className="dark-glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">User Management</h2>
          <button
            onClick={() => setUserModalOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold px-3.5 py-2 rounded-xl transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add User
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Name</th>
                <th className="px-5 py-3.5">Email</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{u.name}</td>
                  <td className="px-5 py-3.5 text-slate-500">{u.email}</td>
                  <td className="px-5 py-3.5 font-semibold text-xs text-[#C6F432]">{u.role}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={u.isActive ? 'ACTIVE' : 'CANCELLED'} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      onClick={() => toggleUser(u.id)}
                      className="text-xs font-medium text-slate-300 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] px-3 py-1.5 rounded-full transition-colors"
                    >
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Email Delivery Logs */}
      <div className="dark-glass-card rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08]">
          <h2 className="text-base font-semibold text-slate-900">Email & Notification Delivery Logs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">Recipient</th>
                <th className="px-5 py-3.5">Template / Subject</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Timestamp</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {emailLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-3 text-slate-800">{log.recipient}</td>
                  <td className="px-5 py-3">
                    <div className="font-medium text-slate-900">{log.subject || log.templateName}</div>
                    {log.errorMessage && <div className="text-xs text-rose-600">{log.errorMessage}</div>}
                  </td>
                  <td className="px-5 py-3">
                    <StatusBadge status={log.status} />
                  </td>
                  <td className="px-5 py-3 text-xs text-slate-500">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {log.status === 'FAILED' && (
                      <button
                        onClick={() => retryEmail(log.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Retry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={userModalOpen} onClose={() => setUserModalOpen(false)} title="Create Staff User">
        <form onSubmit={handleCreateUser} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              required
              value={newUser.name}
              onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              required
              value={newUser.email}
              onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password *</label>
            <input
              type="password"
              required
              minLength={8}
              value={newUser.password}
              onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Role *</label>
            <CustomSelect
              value={newUser.role}
              onChange={(val) => setNewUser({ ...newUser, role: val })}
              options={[
                { value: 'ADMIN', label: 'Admin' },
                { value: 'TELECALLER', label: 'Telecaller' },
                { value: 'TRAINER', label: 'Trainer' },
              ]}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setUserModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#C6F432] hover:bg-[#d4ff4d] text-[#14181C] text-xs font-bold transition-colors"
            >
              Create User
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
