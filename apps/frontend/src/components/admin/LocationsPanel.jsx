import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../hooks/useAuth";
import { adminLocationsApi } from "../../api/adminLocationsApi";

const INPUT_CLASS =
  "mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-50 outline-none focus:border-cyan-400";
const TEXTAREA_CLASS =
  "mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-50 outline-none focus:border-cyan-400 font-mono text-sm";
const SAVE_BUTTON_CLASS =
  "rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed";
const RESET_BUTTON_CLASS =
  "rounded-lg border border-rose-400/50 px-3 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-500/10 disabled:opacity-50 disabled:cursor-not-allowed";
const CARD_CLASS = "rounded-2xl border border-slate-700 bg-slate-900 p-4";
const SECTION_CLASS = "rounded-2xl border border-slate-700 bg-slate-900 p-6";

const STATUS_COLORS = {
  connected: "bg-green-500/20 text-green-300 border-green-500/40",
  ensured: "bg-green-500/20 text-green-300 border-green-500/40",
  running: "bg-green-500/20 text-green-300 border-green-500/40",
  connecting: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
  disconnected: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  missing: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  error: "bg-rose-500/20 text-rose-300 border-rose-500/40",
  degraded: "bg-rose-500/20 text-rose-300 border-rose-500/40",
};

function FloorEditor({ floor, saving, onSave, onReset }) {
  const [name, setName] = useState(floor.effectiveName);
  const [transcript, setTranscript] = useState(floor.effectiveTranscript);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [showDefault, setShowDefault] = useState(false);

  const hasChanges =
    name !== floor.effectiveName || transcript !== floor.effectiveTranscript;
  const hasCustomTranscript = floor.hasCustomTranscript;
  const isEnabled = floor.isEnabled !== false;

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      setMessage({ type: "error", text: "Name is required" });
      return;
    }
    if (name.length > 100) {
      setMessage({
        type: "error",
        text: "Name must be 100 characters or less",
      });
      return;
    }
    if (transcript.length > 50000) {
      setMessage({
        type: "error",
        text: "Transcript must be 50,000 characters or less",
      });
      return;
    }

    try {
      setMessage({ type: "", text: "" });
      await onSave({ customName: name.trim(), customTranscript: transcript });
      setMessage({ type: "success", text: "Floor saved successfully" });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }, [name, transcript, onSave]);

  const handleReset = useCallback(async () => {
    try {
      setMessage({ type: "", text: "" });
      await onReset();
      setMessage({ type: "success", text: "Transcript reset to default" });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }, [onReset]);

  const handleToggle = useCallback(async () => {
    try {
      setMessage({ type: "", text: "" });
      await onSave({ isEnabled: !isEnabled });
      setMessage({
        type: "success",
        text: isEnabled ? "Floor turned off" : "Floor turned on",
      });
    } catch (err) {
      setMessage({ type: "error", text: err.message });
    }
  }, [isEnabled, onSave]);

  const toggleClass = isEnabled
    ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25"
    : "border-rose-400/60 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25";

  return (
    <div className={CARD_CLASS} role="listitem">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs tracking-[0.2em] text-slate-400 uppercase">
            {floor.id}
          </p>
          <p className="text-xs text-slate-500">Tour order {floor.index + 1}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={isEnabled}
            aria-label={`${floor.id} floor ${isEnabled ? "on" : "off"}`}
            onClick={handleToggle}
            disabled={saving}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${toggleClass}`}
          >
            <span
              className="size-2 rounded-full bg-current"
              aria-hidden="true"
            />
            {isEnabled ? "On" : "Off"}
          </button>
          {floor.hasDefaultTranscript && hasCustomTranscript && (
            <button
              type="button"
              className="text-xs text-cyan-300 underline hover:text-cyan-200"
              onClick={() => setShowDefault(!showDefault)}
            >
              {showDefault ? "Hide" : "Show"} default transcript
            </button>
          )}
        </div>
      </div>

      {showDefault &&
        floor.hasDefaultTranscript &&
        floor.defaultTranscriptFile && (
          <div className="mt-3 max-h-48 overflow-auto rounded-lg border border-slate-700 bg-slate-950 p-3">
            <p className="mb-1 text-xs font-medium text-cyan-300">
              Default transcript ({floor.defaultTranscriptFile}):
            </p>
            <pre className="font-mono text-xs whitespace-pre-wrap text-slate-300">
              {floor.effectiveTranscript}
            </pre>
          </div>
        )}

      <label className="mt-3 block text-sm text-slate-200">
        Name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={INPUT_CLASS}
          maxLength={100}
          disabled={saving}
        />
      </label>

      <label className="mt-3 block text-sm text-slate-200">
        Transcript
        <textarea
          value={transcript}
          onChange={(event) => setTranscript(event.target.value)}
          className={TEXTAREA_CLASS}
          rows={6}
          maxLength={50000}
          disabled={saving}
          placeholder={
            floor.hasDefaultTranscript
              ? "Default transcript will be used if left empty"
              : "No default transcript available"
          }
        />
      </label>

      {message.text && (
        <p
          className={`mt-2 text-sm ${message.type === "success" ? "text-cyan-200" : "text-rose-200"}`}
          role="status"
        >
          {message.text}
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          className={SAVE_BUTTON_CLASS}
          onClick={handleSave}
          disabled={saving || !hasChanges}
        >
          {saving ? "Saving..." : "Save"}
        </button>
        {floor.hasDefaultTranscript && (
          <button
            type="button"
            className={RESET_BUTTON_CLASS}
            onClick={handleReset}
            disabled={saving}
          >
            Reset to Default
          </button>
        )}
        {!floor.hasDefaultTranscript && floor.hasCustomTranscript && (
          <button
            type="button"
            className={RESET_BUTTON_CLASS}
            onClick={handleReset}
            disabled={saving}
          >
            Clear Transcript
          </button>
        )}
      </div>
    </div>
  );
}

function BackendStatus({ status, loading, onRefresh }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNow(() => Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const lastChecked = status?.checkedAt ? new Date(status.checkedAt) : null;

  const getTimeAgo = (date) => {
    if (!date) return "never";
    const seconds = Math.floor((now - date.getTime()) / 1000);
    if (seconds < 60) return "just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  const statusItems = [
    { key: "mongodb", label: "MongoDB Connection" },
    { key: "analyticsIndexes", label: "Analytics Indexes" },
    { key: "api", label: "CIIT Campus Tour API" },
  ];

  if (loading && !status) {
    return (
      <section className={SECTION_CLASS}>
        <h3 className="text-lg font-semibold text-white">Backend Status</h3>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {statusItems.map(({ key, label }) => (
            <div
              key={key}
              className="animate-pulse rounded-lg border border-slate-700 bg-slate-950 p-4"
            >
              <p className="text-sm font-medium text-slate-300">{label}</p>
              <div className="mt-2 h-4 w-3/4 rounded bg-slate-800"></div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className={SECTION_CLASS}>
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-white">Backend Status</h3>
        <div className="flex items-center gap-3">
          {lastChecked && (
            <span className="text-xs text-slate-400">
              Last checked: {getTimeAgo(lastChecked)}
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm text-slate-200 transition hover:border-cyan-400 hover:text-cyan-200 disabled:opacity-50"
          >
            {loading ? "Checking..." : "Refresh"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {statusItems.map(({ key, label }) => {
          const value = status?.[key] || "unknown";
          const colorClass =
            STATUS_COLORS[value] ||
            "bg-slate-500/20 text-slate-300 border-slate-500/40";
          const displayValue =
            value.charAt(0).toUpperCase() +
            value.slice(1).replace(/([A-Z])/g, " $1");

          return (
            <div
              key={key}
              className="rounded-lg border border-slate-700 bg-slate-950 p-4"
            >
              <p className="text-sm font-medium text-slate-300">{label}</p>
              <div className="mt-2">
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${colorClass}`}
                >
                  {displayValue}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AdminSettings({ user }) {
  const [username, setUsername] = useState(user?.username || "");
  const [email, setEmail] = useState(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  const hasChanges =
    username !== user?.username || email !== user?.email || newPassword;

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();

      if (!currentPassword) {
        setMessage({ type: "error", text: "Current password is required" });
        return;
      }

      if (newPassword && newPassword.length < 8) {
        setMessage({
          type: "error",
          text: "New password must be at least 8 characters",
        });
        return;
      }

      if (newPassword !== confirmPassword) {
        setMessage({ type: "error", text: "New passwords do not match" });
        return;
      }

      if (!hasChanges) {
        setMessage({ type: "error", text: "No changes to save" });
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setMessage({ type: "error", text: "Invalid email format" });
        return;
      }

      try {
        setSaving(true);
        setMessage({ type: "", text: "" });

        await adminLocationsApi.updateSettings({
          username: username.trim() || undefined,
          email: email.trim() || undefined,
          currentPassword,
          newPassword: newPassword || undefined,
        });

        setMessage({ type: "success", text: "Settings updated successfully" });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      } catch (err) {
        setMessage({ type: "error", text: err.message });
      } finally {
        setSaving(false);
      }
    },
    [
      currentPassword,
      newPassword,
      confirmPassword,
      hasChanges,
      username,
      email,
    ],
  );

  return (
    <section className={SECTION_CLASS}>
      <h3 className="text-lg font-semibold text-white">Account Settings</h3>
      <p className="mt-1 text-sm text-slate-400">
        Current password required for any changes. Username and email changes
        take effect immediately.
      </p>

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
          <label className="block text-sm text-slate-200">
            Current Password
          </label>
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
          <label className="block text-sm text-slate-200">
            New Password (leave blank to keep current)
          </label>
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
          <label className="block text-sm text-slate-200">
            Confirm New Password
          </label>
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
          <p
            className={`rounded-lg px-3 py-2 text-sm ${message.type === "success" ? "border border-cyan-400/40 bg-cyan-500/10 text-cyan-200" : "border border-rose-400/40 bg-rose-500/10 text-rose-200"}`}
            role="status"
          >
            {message.text}
          </p>
        )}

        <button
          type="submit"
          disabled={saving || !hasChanges}
          className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </section>
  );
}

export default function LocationsPanel() {
  const { user } = useAuth();
  const [floors, setFloors] = useState([]);
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [statusLoading, setStatusLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadFloors = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await adminLocationsApi.getFloors();
      setFloors(response.floors ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStatus = useCallback(async () => {
    try {
      setStatusLoading(true);
      const response = await adminLocationsApi.getStatus();
      setStatus(response);
    } catch (err) {
      console.error("Failed to load status:", err);
    } finally {
      setStatusLoading(false);
    }
  }, []);

  const saveFloor = useCallback(async (floorId, data) => {
    try {
      setSaving((prev) => ({ ...prev, [floorId]: true }));
      setError(null);
      const response = await adminLocationsApi.updateFloor(floorId, data);
      setFloors((prev) =>
        prev.map((f) => (f.id === floorId ? response.floor : f)),
      );
      return response.floor;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSaving((prev) => ({ ...prev, [floorId]: false }));
    }
  }, []);

  const resetFloorTranscript = useCallback(async (floorId) => {
    try {
      setSaving((prev) => ({ ...prev, [floorId]: true }));
      setError(null);
      const response = await adminLocationsApi.resetFloorTranscript(floorId);
      setFloors((prev) =>
        prev.map((f) => (f.id === floorId ? response.floor : f)),
      );
      return response.floor;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setSaving((prev) => ({ ...prev, [floorId]: false }));
    }
  }, []);

  const getDefaultTranscript = useCallback(async (floorId) => {
    try {
      const response = await adminLocationsApi.getDefaultTranscript(floorId);
      return response.transcript;
    } catch (err) {
      setError(err.message);
      throw err;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      await loadFloors();
      if (mounted) await loadStatus();
    }
    init();
    return () => {
      mounted = false;
    };
  }, [loadFloors, loadStatus]);

  useEffect(() => {
    const interval = setInterval(() => {
      loadStatus();
    }, 30000);
    return () => clearInterval(interval);
  }, [loadStatus]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div
          className="h-8 w-8 animate-spin rounded-full border-b-2 border-cyan-400"
          aria-label="Loading floors"
        ></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-rose-400/40 bg-rose-500/10 p-4 text-rose-200">
        <p className="font-medium">Failed to load floors</p>
        <p className="mt-1 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className={SECTION_CLASS}>
        <p className="text-xs font-semibold tracking-[0.25em] text-cyan-400 uppercase">
          Location Manager
        </p>
        <h2 className="mt-3 text-2xl font-bold text-white">
          Tour Floor Management
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Manage tour locations. Edit floor names and narration transcripts.
          Changes persist across sessions.
        </p>
      </header>

      <BackendStatus
        status={status}
        loading={statusLoading}
        onRefresh={loadStatus}
      />

      <section className={SECTION_CLASS}>
        <h3 className="text-lg font-semibold text-white">Floor List</h3>
        <p className="mt-1 text-sm text-slate-400">
          Click Save on each floor to persist changes. Use Reset to revert
          transcript to default.
        </p>
        <div className="mt-4 space-y-4" role="list" aria-label="Tour floors">
          {floors.map((floor) => (
            <FloorEditor
              key={floor.id}
              floor={floor}
              saving={saving[floor.id]}
              onSave={(data) => saveFloor(floor.id, data)}
              onReset={() => resetFloorTranscript(floor.id)}
              onGetDefaultTranscript={() => getDefaultTranscript(floor.id)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
