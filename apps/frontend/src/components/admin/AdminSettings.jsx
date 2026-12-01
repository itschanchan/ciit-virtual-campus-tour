import { useState, useCallback } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { adminLocationsApi } from '../../api/adminLocationsApi';

const INPUT_CLASS = 'mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-50 outline-none focus:border-cyan-400';
const CARD_CLASS = 'rounded-2xl border border-slate-700 bg-slate-900 p-6';
const BUTTON_CLASS = 'rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed';

export default function AdminSettings() {
  const { user, updateUser } = useAuth();
  const [username, setUsername] = useState(user?.username || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [saving, setSaving] = useState(false);

  const hasChanges = username !== user?.username || email !== user?.email || newPassword;

  const handleSubmit = useCallback(async (event) => {
    event.preventDefault();

    if (!currentPassword) {
      setMessage({ type: 'error', text: 'Current password is required' });
      return;
    }

    if (newPassword && newPassword.length < 8) {
      setMessage({ type: 'error', text: 'New password must be at least 8 characters' });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }

    if (!hasChanges) {
      setMessage({ type: 'error', text: 'No changes to save' });
      return;
    }

    // Email validation
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage({ type: 'error', text: 'Invalid email format' });
      return;
    }

    try {
      setSaving(true);
      setMessage({ type: '', text: '' });

      const data = await adminLocationsApi.updateSettings({
        username: username.trim() || undefined,
        email: email.trim() || undefined,
        currentPassword,
        newPassword: newPassword || undefined,
      });

      // Update user context with new data
      if (data.token && updateUser) {
        // The auth hook will handle token refresh
        updateUser(data.user);
      }

      setMessage({ type: 'success', text: 'Settings updated successfully' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  }, [currentPassword, newPassword, confirmPassword, hasChanges, username, email, updateUser]);

  return (
    <section className={CARD_CLASS}>
      <h3 className="text-lg font-semibold text-white">Account Settings</h3>
      <p className="mt-1 text-sm text-slate-400">Current password required for any changes. Username and email changes take effect immediately.</p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label className="block text-sm text-slate-200">Username</label>
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            className={INPUT_CLASS}
            maxLength={50}
            disabled={saving}
            pattern="[a-zA-Z0-9_]+"
            title="Alphanumeric and underscore only"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-200">Email</label>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={INPUT_CLASS}
            maxLength={100}
            disabled={saving}
          />
        </div>

        <div>
          <label className="block text-sm text-slate-200">Current Password</label>
          <input
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className={INPUT_CLASS}
            disabled={saving}
            required
            autoComplete="current-password"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-200">New Password (leave blank to keep current)</label>
          <input
            type="password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className={INPUT_CLASS}
            minLength={8}
            maxLength={128}
            disabled={saving}
            autoComplete="new-password"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-200">Confirm New Password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className={INPUT_CLASS}
            disabled={saving}
            autoComplete="new-password"
          />
        </div>

        {message.text && (
          <p className={`rounded-lg px-3 py-2 text-sm ${message.type === 'success' ? 'border border-cyan-400/40 bg-cyan-500/10 text-cyan-200' : 'border border-rose-400/40 bg-rose-500/10 text-rose-200'}`} role="status">
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || !hasChanges}
          className={BUTTON_CLASS}
        >
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </section>
  );
}