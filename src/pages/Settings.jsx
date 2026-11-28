import { useState, useEffect } from 'react';
import { Save, Lock, Info } from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PageHeader from '../components/common/PageHeader';
import LoadingSpinner from '../components/common/LoadingSpinner';
import { useToast } from '../components/common/Toast';
import { getSettings, updateSettings } from '../services/reportService';
import { changePassword } from '../services/authService';
import { formatPKR } from '../utils/format';

export default function Settings() {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [appForm, setAppForm]   = useState({ applicationName: '', defaultSessionIncome: '' });
  const [pwForm, setPwForm]     = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [showPw, setShowPw]     = useState(false);

  useEffect(() => {
    getSettings()
      .then((s) => {
        setSettings(s);
        setAppForm({ applicationName: s.applicationName, defaultSessionIncome: s.defaultSessionIncome });
      })
      .catch(() => toast('Failed to load settings.', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleSaveApp = async () => {
    setSaving(true);
    try {
      const updated = await updateSettings({
        applicationName:      appForm.applicationName,
        defaultSessionIncome: parseFloat(appForm.defaultSessionIncome),
      });
      setSettings(updated);
      toast('Settings saved.', 'success');
    } catch (e) {
      toast(e.response?.data?.message || 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!pwForm.currentPassword || !pwForm.newPassword || !pwForm.confirmPassword) {
      toast('All password fields are required.', 'error'); return;
    }
    if (pwForm.newPassword.length < 8) {
      toast('New password must be at least 8 characters.', 'error'); return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast('New passwords do not match.', 'error'); return;
    }
    setPwSaving(true);
    try {
      await changePassword(pwForm.currentPassword, pwForm.newPassword);
      toast('Password changed successfully.', 'success');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (e) {
      toast(e.response?.data?.message || 'Failed to change password.', 'error');
    } finally {
      setPwSaving(false);
    }
  };

  if (loading) return <AppLayout><LoadingSpinner className="mt-20" size="lg" /></AppLayout>;

  return (
    <AppLayout>
      <PageHeader title="Settings" subtitle="Application configuration and security" />

      <div className="grid lg:grid-cols-2 gap-6">
        {/* App Settings */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
            <Info className="h-4 w-4 text-blue-600" /> Application Settings
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Application Name</label>
              <input
                type="text"
                value={appForm.applicationName}
                onChange={(e) => setAppForm({ ...appForm, applicationName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Default Session Income (PKR)
              </label>
              <input
                type="number"
                value={appForm.defaultSessionIncome}
                onChange={(e) => setAppForm({ ...appForm, defaultSessionIncome: e.target.value })}
                min="0" step="0.01"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-xs text-slate-400">
                This sets the default for new sessions only. Existing session records are not affected.
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Currency</label>
              <input type="text" value="PKR (Rs.)" disabled
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Timezone</label>
              <input type="text" value="Asia/Karachi (UTC+5)" disabled
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-slate-50 text-slate-500 cursor-not-allowed"
              />
            </div>
            <button
              onClick={handleSaveApp} disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {saving ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Save className="h-4 w-4" />}
              {saving ? 'Saving…' : 'Save Settings'}
            </button>
          </div>
        </div>

        {/* Password Change */}
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-semibold text-slate-800 mb-5 flex items-center gap-2">
            <Lock className="h-4 w-4 text-blue-600" /> Change Password
          </h2>
          <div className="space-y-4">
            {[
              { key: 'currentPassword', label: 'Current Password' },
              { key: 'newPassword',     label: 'New Password (min 8 characters)' },
              { key: 'confirmPassword', label: 'Confirm New Password' },
            ].map(({ key, label }) => (
              <div key={key}>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
                <input
                  type={showPw ? 'text' : 'password'}
                  value={pwForm[key]}
                  onChange={(e) => setPwForm({ ...pwForm, [key]: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="••••••••"
                />
              </div>
            ))}
            <label className="flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
              <input type="checkbox" checked={showPw} onChange={() => setShowPw(!showPw)} className="rounded" />
              Show passwords
            </label>
            <button
              onClick={handleChangePassword} disabled={pwSaving}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {pwSaving ? <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" /> : <Lock className="h-4 w-4" />}
              {pwSaving ? 'Changing…' : 'Change Password'}
            </button>
          </div>
        </div>

        {/* DB Info */}
        <div className="lg:col-span-2 bg-slate-50 rounded-xl border border-slate-200 p-6">
          <h2 className="font-semibold text-slate-700 mb-4 text-sm">Database Backup Information</h2>
          <div className="space-y-2 text-sm text-slate-600">
            <p><strong>Backup:</strong> Run <code className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-mono">mongodump --uri="YOUR_MONGODB_URI" --out=./backup</code></p>
            <p><strong>Restore:</strong> Run <code className="bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs font-mono">mongorestore --uri="YOUR_MONGODB_URI" ./backup</code></p>
            <p className="text-xs text-slate-500 mt-3">
              Never run seed scripts on a production database that already has data — seed only inserts missing records and skips existing ones.
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
