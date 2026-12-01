# Feature Specification: Transcript Persistence Across Floors

**Feature Branch**: `033-transcript-persistence`

**Created**: 2026-12-01

**Status**: Draft

**Input**: User description: "Transcript persistence in FloatingMenu.jsx: the transcript should stay in its current state when switching floors (e.g., if the user opens the transcript and switches from LG to UG, the transcript remains open; if the user scrolls down the transcript, that state is retained when returning to that floor; if the person closes the transcript, it stays closed)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Transcript stays open or closed when switching floors (Priority: P1)

A campus visitor opens the narration transcript for a floor (for example, LG) and then switches to another floor (for example, UG). The transcript panel remains open, now showing the new floor's transcript, so the visitor can keep reading without reopening it. If the visitor closes the transcript, it stays closed when they switch to other floors.

**Why this priority**: The core request is that the transcript must not unexpectedly close or reopen when navigating between floors. This is the primary value and the reported pain point.

**Independent Test**: Open the transcript on one floor, switch to another floor, and confirm the transcript stays open and shows the new floor's text. Close the transcript, switch floors, and confirm it stays closed.

**Acceptance Scenarios**:

1. **Given** the transcript is open on LG, **When** the visitor switches to UG, **Then** the transcript remains open and displays UG's transcript.
2. **Given** the transcript is closed, **When** the visitor switches floors, **Then** the transcript remains closed.
3. **Given** the transcript is open on any floor, **When** the visitor closes it, **Then** it stays closed after switching to another floor.

---

### User Story 2 - Each floor remembers its reading position (Priority: P2)

A visitor scrolls partway down the transcript on one floor (for example, LG), then visits another floor (for example, UG), and later returns to LG. The transcript on LG is restored to the reading position where the visitor left it.

**Why this priority**: Retaining scroll position per floor lets visitors resume reading where they stopped, which is valuable when transcripts are long and visitors explore several floors.

**Independent Test**: Scroll the transcript on LG, switch to UG, then return to LG, and confirm the scroll position is restored.

**Acceptance Scenarios**:

1. **Given** the visitor scrolled to the middle of LG's transcript, **When** they return to LG, **Then** the transcript is scrolled to the same position.
2. **Given** the visitor scrolls UG's transcript to a different position, **When** they return to UG, **Then** UG's own position is restored, independent of LG's.
3. **Given** the visitor never scrolled a floor's transcript, **When** they visit it, **Then** the transcript starts at the top.

---

### User Story 3 - Transcript state survives a page reload (Priority: P3)

A visitor who reloads the page or returns later finds the transcript in the same open/closed state and, for each floor, the same reading position as before.

**Why this priority**: Durable persistence is a natural extension of remembering state and keeps the experience consistent across sessions. It is lower priority because it is not required for the in-session floor-switching behavior.

**Independent Test**: Set a transcript state, reload the page, and confirm the state is preserved.

**Acceptance Scenarios**:

1. **Given** the transcript is open and scrolled on LG, **When** the visitor reloads the page, **Then** the transcript is open on LG at the same scroll position.
2. **Given** the transcript is closed, **When** the visitor reloads the page, **Then** the transcript remains closed.

---

### Edge Cases

- A floor has no narration or no transcript: no transcript is shown, and any saved state for it does not affect other floors.
- A new narration recording replaces a floor's transcript: the saved reading position for that floor is reset so stale content is never shown at an old position.
- Stored state is missing, corrupted, or unavailable (for example, storage blocked): the transcript falls back to closed at the top without errors.
- The visitor rapidly switches floors while the transcript is open: the state stays consistent with no intermediate flicker or error.
- The visitor switches floors while the transcript is closed: nothing opens unexpectedly.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When a visitor switches floors, the system MUST keep the transcript in its current open/closed state.
- **FR-002**: When the transcript is open and the visitor switches floors, the transcript MUST remain open and show the destination floor's transcript.
- **FR-003**: When the visitor closes the transcript, it MUST remain closed across subsequent floor switches until the visitor reopens it.
- **FR-004**: The system MUST remember each floor's transcript scroll (reading) position independently.
- **FR-005**: When a visitor returns to a floor, the system MUST restore that floor's previously saved scroll position.
- **FR-006**: When a visitor scrolls the transcript, the system MUST update the saved scroll position for the current floor.
- **FR-007**: The system MUST keep one floor's scroll position from affecting another floor's transcript.
- **FR-008**: The transcript state (open/closed and per-floor scroll position) MUST persist across page reloads in the same browser.
- **FR-009**: When a floor's transcript content is replaced by a new narration recording, the system MUST reset that floor's saved reading position to the top so stale content is never shown.
- **FR-010**: Floors without narration or transcript content MUST NOT show a transcript and MUST NOT use or display another floor's saved state.
- **FR-011**: If saved state is missing, corrupted, or storage is unavailable, the system MUST fall back to a closed transcript at the top without showing an error.
- **FR-012**: The persistence behavior MUST be consistent across mobile, tablet, and desktop layouts.

### Key Entities *(include if feature involves data)*

- **Transcript State**: The remembered presentation of the narration transcript, consisting of whether it is open or closed and, for each floor, the reading (scroll) position.
- **Floor**: A campus level (for example, LG, UG, 1F) that has its own narration and transcript and identifies which saved reading position applies.
- **Transcript**: The text alternative to the narration shown in the floating panel.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of floor switches preserve the transcript's open/closed state (no unexpected opening or closing).
- **SC-002**: 100% of returns to a previously scrolled floor restore the exact saved reading position.
- **SC-003**: 0 instances of one floor's scroll position appearing on another floor.
- **SC-004**: 100% of page reloads restore the saved transcript state.
- **SC-005**: 0 user-visible errors when saved state is missing, corrupted, or storage is unavailable.

## Assumptions

- The transcript is a single floating panel shared across floors, so its open/closed state is shared across floors rather than tracked separately per floor; this matches the described behavior of the transcript "remaining open" when switching floors.
- Each floor independently remembers its own transcript reading (scroll) position.
- State persists across page reloads using durable browser storage, consistent with existing narration and sidebar persistence.
- Existing transcript content, narration playback, and the floating menu layout are reused; no redesign is in scope.
- The set of floors and their narration/transcript content remain unchanged.
- Visitors use a modern browser; when storage is blocked, the feature degrades gracefully (state is simply not remembered).
