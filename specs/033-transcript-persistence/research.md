# Phase 0 Research: Transcript Persistence Across Floors

This document records the technical decisions needed to implement the feature and resolves all open questions. No `NEEDS CLARIFICATION` items remain.

## Decision 1: Persistence model

**Decision**: Store one **shared** transcript open/closed flag plus a **per-floor** scroll position.

**Rationale**: The spec's primary scenario is "open the transcript on LG, switch to UG, and it stays open." A shared open flag satisfies this directly and avoids a jarring auto-close when the destination floor was last viewed with the panel closed. Scroll position is inherently per-floor so visitors resume reading on each floor independently (FR-004, FR-005).

**Alternatives considered**:
- *Fully independent open state per floor*: rejected because switching to a floor last viewed closed would unexpectedly close the panel, contradicting the stated "remains open" behavior.
- *Single global state including one shared scroll position*: rejected because it would leak one floor's reading position into another (violates FR-007).

## Decision 2: Storage key scheme

**Decision**:
- `ciit_transcript_open` → JSON boolean for the shared open flag.
- `ciit_transcript_scroll_<floor>` → JSON number for that floor's scroll offset.

**Rationale**: Separate keys keep the shared flag and per-floor offsets independent, so toggling open/closed never overwrites a saved scroll position. Keys are namespaced (`ciit_transcript_`) consistently with existing `ciit_narration_state` and `ciit_sidebar_open` storage. Small and easy to inspect.

**Alternatives considered**:
- *Single JSON blob with `{ isOpen, scrollByFloor }`*: workable but rewrites the entire blob on every scroll event; separate keys keep writes minimal and avoid clobbering.
- *Per-floor keys each containing `{ isOpen, scrollTop }`*: rejected because it duplicates the shared flag across floors and creates consistency bugs.

## Decision 3: Scroll restoration timing

**Decision**: Restore the saved scroll offset after the transcript panel is rendered, using a single `requestAnimationFrame` callback, only when the panel is open.

**Rationale**: The panel is always mounted but collapsed via CSS grid; assigning `scrollTop` before layout settles can be ignored. A single frame delay is reliable and cheap. Guarding on `isOpen` avoids restoring while the panel is collapsed.

**Alternatives considered**:
- *Synchronous assignment in render/effect without rAF*: may run before the scroll container has its final size, producing no-op restores.
- *`setTimeout`*: arbitrary and slower; rAF aligns with the browser paint.

## Decision 4: Recording/content change reset

**Decision**: When the narration recording for the current floor changes (`narration.audioSrc` changes), reset that floor's saved scroll offset to the top (0). Keep the shared open flag unchanged.

**Rationale**: Satisfies FR-009 — a new recording's transcript should not open at an old reading position tied to different content. Resetting only the offset (not the open flag) keeps behavior consistent with the shared-open model.

**Alternatives considered**:
- *Close the panel on recording change*: the current code does this, but the spec only requires resetting the reading position; force-closing would contradict the "stays open" expectation and surprise visitors.

## Decision 5: Missing/corrupt/blocked storage handling

**Decision**: Every storage read/write is wrapped in `try/catch` and guarded by a `typeof window` check. Reads normalize types and return safe defaults (`false` for open, `0` for scroll). Writes are best-effort and never throw.

**Rationale**: Satisfies FR-011 and mirrors the defensive pattern already used in `narrationStorage.js` and `sidebarStorage.js`. Prevents storage quota/privacy-mode errors from breaking the tour.

**Alternatives considered**:
- *Let errors propagate*: would break the floating menu in private browsing or when storage is disabled.

## Decision 6: Testing strategy

**Decision**:
- Unit tests for `transcriptStorage` (round-trip, defaults, invalid JSON, throwing storage, per-floor isolation).
- Component tests in `FloatingMenu.test.jsx` for: open/closed state preserved across a `floorLabel` change, scroll offset restored per floor, scroll writes on scroll, recording change resets offset, graceful behavior with storage unavailable.

**Rationale**: Satisfies Constitution Principle III (test-first, regression coverage). The storage helper is pure and easy to unit test; the component behavior is verified with Testing Library + jsdom.

**Alternatives considered**:
- *End-to-end browser tests only*: heavier, slower, and not part of the current toolchain; unit + component tests match the repo's existing conventions.
