# Contract: transcriptStorage

A pure, dependency-free module at `apps/frontend/src/lib/transcriptStorage.js` that persists the transcript presentation state in `localStorage`. It is the single testable interface for persistence; `FloatingMenu` consumes it.

## Constants

- `STORAGE_OPEN_KEY = 'ciit_transcript_open'`
- `SCROLL_KEY_PREFIX = 'ciit_transcript_scroll_'`

## Functions

### `readTranscriptOpen(): boolean`

- Returns the shared open flag.
- Returns `false` when: no key, invalid JSON, non-boolean value, `window` unavailable, or storage access throws.
- Never throws.

### `writeTranscriptOpen(open: boolean): void`

- Stores `Boolean(open)` under `STORAGE_OPEN_KEY` as JSON.
- Best-effort: swallows storage errors; no-op when `window` is unavailable.
- Does not touch any scroll offsets.

### `readTranscriptScroll(floor: string): number`

- Returns the saved scroll offset for `floor`.
- Returns `0` when: empty `floor`, no key, invalid JSON, non-numeric/negative value, `window` unavailable, or storage access throws.
- Never throws.

### `writeTranscriptScroll(floor: string, scrollTop: number): void`

- Stores a finite, non-negative `scrollTop` under `SCROLL_KEY_PREFIX + floor` as JSON.
- No-op when `floor` is empty or `window` is unavailable.
- Best-effort: swallows storage errors.
- Does not touch the shared open flag.

### `clearTranscriptScroll(floor: string): void`

- Removes the scroll entry for `floor`.
- No-op when `floor` is empty or `window` is unavailable.
- Best-effort: swallows storage errors.

## Guarantees

| Guarantee | Requirement |
|-----------|-------------|
| Shared open flag is independent of per-floor scroll entries | FR-007 |
| Per-floor scroll entries are isolated | FR-004, FR-007 |
| No function throws on storage failure | FR-011 |
| SSR-safe (guards `typeof window`) | FR-011 |
| Defaults are safe (`false`, `0`) | FR-011 |

## Consumer expectations (`FloatingMenu`)

- Initialize `transcriptOpen` from `readTranscriptOpen()`.
- Write `isOpen` on toggle only; never write scroll from the toggle path.
- On floor change while open, restore `readTranscriptScroll(floorLabel)` after the panel renders (one `requestAnimationFrame`).
- On scroll, write `writeTranscriptScroll(floorLabel, event.currentTarget.scrollTop)`.
- On recording change for the current floor, `writeTranscriptScroll(floorLabel, 0)`.
- Do not render a transcript for floors without narration content.
