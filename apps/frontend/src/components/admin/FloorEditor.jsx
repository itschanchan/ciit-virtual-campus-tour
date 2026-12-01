import { useState, useCallback } from 'react';

const INPUT_CLASS = 'mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-50 outline-none focus:border-cyan-400';
const TEXTAREA_CLASS = 'mt-1 w-full rounded-lg border border-slate-600 bg-slate-950 px-3 py-2 text-slate-50 outline-none focus:border-cyan-400 font-mono text-sm';
const SAVE_BUTTON_CLASS = 'rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed';
const RESET_BUTTON_CLASS = 'rounded-lg border border-rose-400/50 px-3 py-2 text-sm font-medium text-rose-200 transition hover:bg-rose-500/10 disabled:opacity-50 disabled:cursor-not-allowed';

export default function FloorEditor({ floor, saving, onSave, onReset }) {
  const [name, setName] = useState(floor.effectiveName);
  const [transcript, setTranscript] = useState(floor.effectiveTranscript);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showDefault, setShowDefault] = useState(false);

  const hasChanges = name !== floor.effectiveName || transcript !== floor.effectiveTranscript;
  const hasCustomTranscript = floor.hasCustomTranscript;

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      setMessage({ type: 'error', text: 'Name is required' });
      return;
    }
    if (name.length > 100) {
      setMessage({ type: 'error', text: 'Name must be 100 characters or less' });
      return;
    }
    if (transcript.length > 50000) {
      setMessage({ type: 'error', text: 'Transcript must be 50,000 characters or less' });
      return;
    }

    try {
      setMessage({ type: '', text: '' });
      await onSave({ customName: name.trim(), customTranscript: transcript });
      setMessage({ type: 'success', text: 'Floor saved successfully' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }, [name, transcript, onSave]);

  const handleReset = useCallback(async () => {
    try {
      setMessage({ type: '', text: '' });
      await onReset();
      setMessage({ type: 'success', text: 'Transcript reset to default' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  }, [onReset]);

  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-900 p-4" role="listitem">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{floor.id}</p>
          <p className="text-xs text-slate-500">Tour order {floor.index + 1}</p>
        </div>
        {floor.hasDefaultTranscript && hasCustomTranscript && (
          <button
            type="button"
            className="text-xs text-cyan-300 hover:text-cyan-200 underline"
            onClick={() => setShowDefault(!showDefault)}
          >
            {showDefault ? 'Hide' : 'Show'} default transcript
          </button>
        )}
      </div>

      {showDefault && floor.hasDefaultTranscript && floor.defaultTranscriptFile && (
        <div className="mt-3 p-3 rounded-lg border border-slate-700 bg-slate-950 max-h-48 overflow-auto">
          <p className="text-xs font-medium text-cyan-300 mb-1">Default transcript ({floor.defaultTranscriptFile}):</p>
          <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono">{floor.effectiveTranscript}</pre>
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
          placeholder={floor.hasDefaultTranscript ? 'Default transcript will be used if left empty' : 'No default transcript available'}
        />
      </label>

      {message.text && (
        <p className={`mt-2 text-sm ${message.type === 'success' ? 'text-cyan-200' : 'text-rose-200'}`} role="status">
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
          {saving ? 'Saving...' : 'Save'}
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