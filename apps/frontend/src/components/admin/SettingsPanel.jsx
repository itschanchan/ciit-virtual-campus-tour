import { useState, useCallback } from 'react'
import { getSortedLocations } from '../../lib/catalog'
import { getDefaultLocationId } from '../../lib/adminContent'
import { adminLocationsApi } from '../../api/adminLocationsApi'

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-50 outline-none focus:border-cyan-400'
const CARD_CLASS = 'rounded-2xl border border-slate-700 bg-slate-900 p-6'

function AccountSettingsForm({ user, updateUser }) {
  const [username, setUsername] = useState(user?.username || '')
  const [email, setEmail] = useState(user?.email || '')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState({ type: '', text: '' })
  const [saving, setSaving] = useState(false)

  const hasChanges = username !== user?.username || email !== user?.email || newPassword

  const handleSubmit = useCallback(async (event) => {
    event.preventDefault()

    if (!currentPassword) {
      setMessage({ type: 'error', text: 'Current password is required' })
      return
    }

    if (newPassword && newPassword.length < 8) {
      setMessage({ type: 'error', text: 'New password must be at least 8 characters' })
      return
    }

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match' })
      return
    }

    if (!hasChanges) {
      setMessage({ type: 'error', text: 'No changes to save' })
      return
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setMessage({ type: 'error', text: 'Invalid email format' })
      return
    }

    try {
      setSaving(true)
      setMessage({ type: '', text: '' })

      const data = await adminLocationsApi.updateSettings({
        username: username.trim() || undefined,
        email: email.trim() || undefined,
        currentPassword,
        newPassword: newPassword || undefined,
      })

      // Update user context with new data
      if (data.token && updateUser) {
        updateUser(data.user)
      }

      setMessage({ type: 'success', text: 'Settings updated successfully' })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setMessage({ type: 'error', text: err.message })
    } finally {
      setSaving(false)
    }
  }, [currentPassword, newPassword, confirmPassword, hasChanges, username, email, updateUser])

  return (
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
        className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  )
}

function downloadContent(content) {
  const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'ciit-admin-content.json'
  link.click()
  URL.revokeObjectURL(url)
}

export default function SettingsPanel({ user, updateUser, catalog, content, commit, onResetAll }) {
  const locations = getSortedLocations(catalog)
  const defaultId = getDefaultLocationId(catalog, content)

  function handleDefaultChange(event) {
    const id = event.target.value
    const location = locations.find((item) => item.id === id)
    const nextSettings = { ...content.settings, defaultLocationId: id }
    commit({ ...content, settings: nextSettings }, 'Changed default location', location?.name || id)
  }

  function handleConfirmChange(event) {
    const confirmDeletes = event.target.checked
    const nextSettings = { ...content.settings, confirmDeletes }
    commit({ ...content, settings: nextSettings }, 'Updated preferences')
  }

  function handleResetAll() {
    if (!window.confirm('Reset all gallery, location, and preference changes?')) {
      return
    }

    onResetAll()
  }

  return (
    <div className="space-y-5">
      <header className={CARD_CLASS}>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">
          Settings
        </p>
        <h2 className="mt-3 text-2xl font-bold text-white">Tour and account settings</h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Control the default tour entry point, your admin preferences, and account security.
        </p>
      </header>

      <section className={CARD_CLASS}>
        <h3 className="text-lg font-semibold text-white">Tour preferences</h3>
        <label className="mt-4 block text-sm text-slate-200">
          Default starting location
          <select value={defaultId} onChange={handleDefaultChange} className={INPUT_CLASS}>
            {locations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
        </label>
        <label className="mt-4 flex items-center gap-3 text-sm text-slate-200">
          <input
            type="checkbox"
            checked={content.settings.confirmDeletes}
            onChange={handleConfirmChange}
            className="size-4 rounded border-slate-600 bg-slate-950"
          />
          Ask for confirmation before deleting gallery images
        </label>
      </section>

      <section className={CARD_CLASS}>
        <h3 className="text-lg font-semibold text-white">Administrator account</h3>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-slate-400">Username</dt>
            <dd className="text-slate-100">{user?.username || 'Unknown'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Email</dt>
            <dd className="text-slate-100">{user?.email || 'Not provided'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Role</dt>
            <dd className="text-slate-100">{user?.role || 'admin'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Admin ID</dt>
            <dd className="truncate text-slate-100">{user?.id || 'Unavailable'}</dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-slate-400">Current password required for any changes. Username and email changes take effect immediately.</p>
        <AccountSettingsForm user={user} updateUser={updateUser} />
      </section>

      <section className={CARD_CLASS}>
        <h3 className="text-lg font-semibold text-white">Data management</h3>
        <p className="mt-2 text-sm text-slate-300">
          Customizations are stored in this browser. Export a backup or reset everything to the
          bundled tour content.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => downloadContent(content)}
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200"
          >
            Export content
          </button>
          <button
            type="button"
            onClick={handleResetAll}
            className="rounded-lg border border-rose-400/50 px-4 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-500/10"
          >
            Reset all customizations
          </button>
        </div>
      </section>
    </div>
  )
}
