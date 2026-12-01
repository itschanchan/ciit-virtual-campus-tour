# Tasks: Transcript Persistence Across Floors

**Input**: Design documents from `/specs/033-transcript-persistence/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/, quickstart.md

**Tests**: Test tasks included per Constitution Principle III (Test-First Quality Gate). Write tests first, ensure they fail, then implement.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure (already complete in this repo - no action needed)

- [x] T001 Verify existing project structure matches plan (apps/frontend/src/{components,lib,tests})

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core storage helper that all user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Tests for Foundational Storage Helper

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T002 [P] Create unit tests for transcriptStorage in `apps/frontend/src/tests/transcriptStorage.test.js` covering: read/write open flag, read/write per-floor scroll, invalid JSON handling, throwing storage, per-floor isolation, SSR guard
- [x] T003 [P] Create integration test for storage contract compliance in `apps/frontend/src/tests/transcriptStorage.test.js` verifying contract guarantees from `contracts/transcript-storage.md`

### Implementation for Foundational Storage Helper

- [x] T004 [P] Implement `readTranscriptOpen()` / `writeTranscriptOpen()` in `apps/frontend/src/lib/transcriptStorage.js` with SSR guard, boolean normalization, try/catch swallowing
- [x] T005 [P] Implement `readTranscriptScroll(floor)` / `writeTranscriptScroll(floor, scrollTop)` / `clearTranscriptScroll(floor)` in `apps/frontend/src/lib/transcriptStorage.js` with floor validation, numeric normalization, try/catch swallowing
- [x] T006 Verify all foundational tests pass and storage contract guarantees are met

**Checkpoint**: Foundation ready - `transcriptStorage.js` exports all contract functions, handles edge cases, and passes unit tests. User story implementation can now begin.

---

## Phase 3: User Story 1 - Transcript stays open/closed when switching floors (Priority: P1) 🎯 MVP

**Goal**: The transcript panel's open/closed state is shared across floors and survives floor switches. Opening on LG → switching to UG keeps it open; closing keeps it closed.

**Independent Test**: Open transcript on one floor, switch to another floor, confirm it stays open and shows new floor's transcript. Close transcript, switch floors, confirm it stays closed.

### Tests for User Story 1

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T007 [P] [US1] Add component tests in `apps/frontend/src/tests/FloatingMenu.test.jsx` for: transcript open state preserved across floorLabel change, transcript closed state preserved across floorLabel change, close-then-switch stays closed
- [x] T008 [P] [US1] Add test for FR-010: floor without narration shows no transcript and does not use another floor's state

### Implementation for User Story 1

- [x] T009 [US1] Initialize `transcriptOpen` state from `readTranscriptOpen()` in `apps/frontend/src/components/FloatingMenu.jsx` (lazy initializer)
- [x] T010 [US1] Write `transcriptOpen` to storage on toggle in `apps/frontend/src/components/FloatingMenu.jsx` (effect with `transcriptOpen` dependency)
- [x] T011 [US1] Ensure transcript panel remains mounted and only CSS-hidden when closed (existing pattern - verify no unmount)
- [x] T012 [US1] Guard transcript rendering when `narration` is missing or `floorLabel` has no content (FR-010)
- [x] T013 [US1] Verify FR-012: test behavior on mobile, tablet, desktop viewports (responsive)

**Checkpoint**: At this point, User Story 1 should be fully functional and testable independently. The transcript open/closed state survives floor switches and page does not need reload for this story.

---

## Phase 4: User Story 2 - Each floor remembers its reading position (Priority: P2)

**Goal**: Each floor independently remembers its transcript scroll (reading) position. Returning to a floor restores that floor's exact scroll offset.

**Independent Test**: Scroll transcript on LG, switch to UG (scroll there too), return to LG → LG's position restored; UG's position independent.

### Tests for User Story 2

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T014 [P] [US2] Add component tests in `apps/frontend/src/tests/FloatingMenu.test.jsx` for: scroll position restored per floor on floor switch, per-floor scroll isolation (LG scroll ≠ UG scroll), unscrolled floor starts at top, scroll writes on user scroll
- [x] T015 [P] [US2] Add test for FR-009: recording change (`narration.audioSrc` change) resets that floor's scroll to top

### Implementation for User Story 2

- [x] T016 [P] [US2] Add `transcriptContainerRef` and `handleTranscriptScroll` in `apps/frontend/src/components/FloatingMenu.jsx` writing `writeTranscriptScroll(floorLabel, scrollTop)` on scroll
- [x] T017 [P] [US2] Add effect to restore scroll position on transcript open: read `readTranscriptScroll(floorLabel)` and apply via `requestAnimationFrame` in `apps/frontend/src/components/FloatingMenu.jsx`
- [x] T018 [US2] Add effect to reset scroll to 0 when `narration.audioSrc` changes for current floor (FR-009) in `apps/frontend/src/components/FloatingMenu.jsx`
- [x] T019 [US2] Ensure scroll restoration only runs when transcript is open and `floorLabel` is valid

**Checkpoint**: At this point, User Stories 1 AND 2 should both work independently. Per-floor scroll positions are remembered, restored, and isolated.

---

## Phase 5: User Story 3 - Transcript state survives a page reload (Priority: P3)

**Goal**: The shared open/closed state and all per-floor scroll positions persist across page reloads in the same browser.

**Independent Test**: Set transcript open and scrolled on LG, reload page → transcript open on LG at same position. Closed transcript stays closed after reload.

### Tests for User Story 3

> **NOTE: Write these tests FIRST, ensure they FAIL before implementation**

- [x] T020 [P] [US3] Add integration test in `apps/frontend/src/tests/transcriptStorage.test.js` for: open+scrolled state restored after reload, closed state restored after reload
- [x] T021 [P] [US3] Add test for FR-011: graceful degradation when localStorage is blocked/corrupt (simulate quota exceeded, private mode)

### Implementation for User Story 3

- [x] T022 [US3] Verify initialization from storage already works (lazy initializer in T009 + foundational storage reads) - no new code needed if T004-T005 correct
- [x] T023 [US3] Add integration test hook in `apps/frontend/src/tests/FloatingMenu.test.jsx` that simulates full page reload via localStorage persistence
- [x] T024 [US3] Confirm graceful degradation behavior already implemented in foundational layer (try/catch in storage, default false/0)

**Checkpoint**: All user stories should now be independently functional. Transcript state (open/closed + per-floor scroll) survives page reloads.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories, validation, and cleanup

- [ ] T025 [P] Run quickstart.md validation scenarios (manual browser testing) and document results
- [x] T026 [P] Run full frontend test suite: `npm --prefix apps/frontend run test` - confirm no regressions
- [x] T027 Run lint: `npm run lint` - confirm no new errors
- [ ] T028 [P] Verify edge cases from spec.md §Edge Cases: missing narration floor, new recording reset, corrupt storage, rapid floor switching, closed+switch
- [ ] T029 Update any related documentation if needed (component comments, README)
- [ ] T030 Final review: all 12 FRs satisfied, all 5 SCs measurable, no console errors, responsive across breakpoints

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately (already complete)
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-5)**: All depend on Foundational phase completion
  - US1 (P1) can start after Foundational - no dependencies on other stories
  - US2 (P2) can start after Foundational - no dependencies on US1 (independent per story)
  - US3 (P3) can start after Foundational - no dependencies on US1/US2 (independent per story)
- **Polish (Phase 6)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P2)**: Can start after Foundational (Phase 2) - No dependencies on US1
- **User Story 3 (P3)**: Can start after Foundational (Phase 2) - No dependencies on US1/US2

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation
- Storage helper functions before component integration
- Component effects in order: init → persist → restore → edge cases
- Story complete before moving to next priority (for MVP sequential approach)

### Parallel Opportunities

- All Phase 2 tests (T002, T003) can run in parallel
- All Phase 2 implementation (T004, T005) can run in parallel (different functions, same file - but different exports)
- All US1 tests (T007, T008) can run in parallel
- All US2 tests (T014, T015) can run in parallel
- All US3 tests (T020, T021) can run in parallel
- US1, US2, US3 can be worked on in parallel by different developers after Foundational phase
- Polish tasks (T025, T026, T027, T028) can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Add component tests in apps/frontend/src/tests/FloatingMenu.test.jsx for: transcript open state preserved across floorLabel change..."
Task: "Add test for FR-010: floor without narration shows no transcript..."

# Launch US1 implementation in sequence (each depends on previous):
Task: "Initialize transcriptOpen state from readTranscriptOpen()...."
Task: "Write transcriptOpen to storage on toggle..."
Task: "Ensure transcript panel remains mounted..."
Task: "Guard transcript rendering when narration is missing..."
Task: "Verify FR-012: test behavior on mobile, tablet, desktop..."
```

---

## Parallel Example: User Story 2

```bash
# Launch all tests for User Story 2 together:
Task: "Add component tests for: scroll position restored per floor on floor switch..."
Task: "Add test for FR-009: recording change resets that floor's scroll to top..."

# Launch US2 implementation (T016, T017 can run in parallel as they're different effects):
Task: "Add transcriptContainerRef and handleTranscriptScroll..."
Task: "Add effect to restore scroll position on transcript open..."
# T018 depends on T016/T017:
Task: "Add effect to reset scroll to 0 when narration.audioSrc changes..."
```

---

## Parallel Example: Foundational Phase

```bash
# Launch all foundational tests together:
Task: "Create unit tests for transcriptStorage in apps/frontend/src/tests/transcriptStorage.test.js..."
Task: "Create integration test for storage contract compliance..."

# Launch foundational implementation together (different functions in same file):
Task: "Implement readTranscriptOpen()/writeTranscriptOpen()..."
Task: "Implement readTranscriptScroll()/writeTranscriptScroll()/clearTranscriptScroll()..."
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (already done)
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. **STOP and VALIDATE**: Test User Story 1 independently (open/closed state survives floor switches)
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Foundational together (T002-T006)
2. Once Foundational is done:
   - Developer A: User Story 1 (T007-T013)
   - Developer B: User Story 2 (T014-T019)
   - Developer C: User Story 3 (T020-T024)
3. Stories complete and integrate independently
4. Team converges on Polish (Phase 6)

---

## Notes

- [P] tasks = different files, or different functions in same file with no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing (Constitution Principle III)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence
- The existing implementation in `FloatingMenu.jsx` and `transcriptStorage.js` already covers much of this; tasks describe the test-first approach for a clean implementation