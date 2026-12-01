# Phase 1 Data Model: Transcript Persistence Across Floors

The feature stores a small amount of non-sensitive presentation state. There is no server-side data.

## Entity: TranscriptPresentation

The remembered presentation of the narration transcript.

| Field | Type | Description | Source requirement |
|-------|------|-------------|--------------------|
| `isOpen` | boolean | Whether the transcript panel is open. Shared across all floors. | FR-001, FR-002, FR-003, FR-008 |
| `scrollByFloor` | map<floorLabel, number> | Reading (scroll) offset in pixels for each floor, keyed by floor label (e.g., `"LG"`, `"UG"`, `"1F"`). | FR-004, FR-005, FR-006, FR-007, FR-008 |

### Persistence mapping

| Field | Storage key | Stored shape |
|-------|-------------|--------------|
| `isOpen` | `ciit_transcript_open` | JSON boolean |
| `scrollByFloor[floor]` | `ciit_transcript_scroll_<floor>` | JSON number (pixels) |

### Validation rules

- `isOpen` normalizes to a boolean; any non-true value reads as `false`.
- `scrollByFloor[floor]` normalizes to a finite, non-negative number; missing/invalid reads as `0`.
- A floor label must be a non-empty string; operations with an empty label are no-ops.
- Reads never throw; invalid JSON or blocked storage returns defaults.

## Entity: Floor

A campus level that owns narration and a transcript.

| Field | Type | Description | Source requirement |
|-------|------|-------------|--------------------|
| `label` | string | Floor label such as `"LG"`, `"UG"`, `"1F"`. Identifies the per-floor scroll entry. | FR-004, FR-010 |
| `hasTranscript` | boolean (derived) | True when the floor has narration/transcript content. Floors without content never show a transcript. | FR-010 |

## Entity: Transcript

The text alternative to the narration, shown in the floating panel. Read-only content; not persisted by this feature.

| Field | Type | Description |
|-------|------|-------------|
| `text` | string | Transcript text loaded for the current floor. |

## State Transitions

| From | Event | To | Notes |
|------|-------|----|-------|
| closed | visitor opens transcript | open | Write `isOpen = true`. |
| open | visitor closes transcript | closed | Write `isOpen = false`. Scroll offset is untouched. |
| open (floor A) | visitor switches to floor B | open (floor B) | Shared flag stays `true`; restore floor B's saved scroll offset. |
| closed | visitor switches floors | closed | Shared flag stays `false`; no panel shown. |
| open (floor X) | visitor scrolls | open (floor X) | Write `scrollByFloor[X]`. Other floors unaffected. |
| open (floor X) | recording for floor X changes | open (floor X) | Reset `scrollByFloor[X] = 0`. |
| any | page reload | persisted state | Initialize `isOpen` from storage; restore the active floor's scroll offset when open. |
| any | storage missing/corrupt/blocked | closed at top | Safe defaults; no error shown. |

## Invariants

- Only one `isOpen` value exists at a time (shared across floors).
- A floor's scroll offset never affects another floor's transcript.
- Writes are best-effort and never throw.
