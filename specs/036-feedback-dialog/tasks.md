# Tasks: Feedback Dialog with Embedded Survey

**Input**: Design documents from `/specs/036-feedback-dialog/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Not required for this feature (UI component only, no automated test framework configured). Manual validation scenarios in quickstart.md.

**Organization**: Tasks are grouped by user story so each story can be implemented and verified independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`)
- Every task includes an exact repository-relative file path.

## Path Conventions

- Frontend: `apps/frontend/`
- Feature documentation: `specs/036-feedback-dialog/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the new FeedbackDialog component file and add the Feedback icon import to FloatingMenu.

- [x] T001 Create `apps/frontend/src/components/FeedbackDialog.jsx` with the basic component structure following the FloorDialog pattern (skeleton with props, refs, state, effects, and render returning null initially).
- [x] T002 [P] Add `FeedbackIcon` import to `apps/frontend/src/components/FloatingMenu.jsx` from `@mui/icons-material/Feedback`.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Implement the core FeedbackDialog component with iframe embedding, responsive styling, focus management, and accessibility. This must complete before user story tasks can be verified.

**⚠️ CRITICAL**: Complete this phase before starting any user story verification.

### Implementation for the Foundation

- [x] T003 [P] Implement `FeedbackDialog.jsx` dialog structure: overlay, container, header with title "Feedback" and close button, iframe container with Airtable embed.
- [x] T004 [P] Implement responsive sizing in `FeedbackDialog.jsx` using Tailwind classes: mobile (max-h-[90vh] w-full), tablet (md:max-h-[80vh] md:max-w-[90vw]), desktop (lg:max-h-[85vh] lg:max-w-[600px]).
- [x] T005 [P] Implement focus management in `FeedbackDialog.jsx`: focus trap via useEffect, initial focus on close button, Escape key handler, backdrop click handler, return focus to `returnFocusRef` on close.
- [x] T006 [P] Implement accessibility attributes in `FeedbackDialog.jsx`: `role="dialog"`, `aria-modal="true"`, `aria-labelledby="feedback-dialog-title"`, `aria-describedby="feedback-dialog-description"`, iframe `title="Feedback survey form"`, close button `aria-label="Close feedback dialog"`.
- [x] T007 [P] Implement animations in `FeedbackDialog.jsx`: overlay fade (transition-opacity duration-300), content scale+fade (transition-all duration-300 ease-out), respect `prefers-reduced-motion`.
- [x] T008 [P] Implement `hidePanel` prop handling in `FeedbackDialog.jsx`: when true, apply `aria-hidden="true"` and `inert` to dialog content (matching GalleryDialog pattern).
- [x] T009 [P] Implement Airtable iframe in `FeedbackDialog.jsx` with all preserved attributes: `class="airtable-embed"`, `src="https://airtable.com/embed/apptyVZjNWANdzvVv/pag9yWSBUnylIbOoh/form"`, `frameBorder="0"`, `onMouseWheel={() => {}}`, `width="100%"`, `height="100%"`, `style={{ background: 'transparent', border: '1px solid #ccc' }}`, `title="Feedback survey form"`, `allow="clipboard-write"`.

**Checkpoint**: FeedbackDialog component is fully implemented with responsive design, focus management, accessibility, and iframe embedding.

---

## Phase 3: User Story 1 - Visitor opens feedback dialog from floating menu (Priority: P1) 🎯 MVP

**Goal**: A visitor clicks the "Feedback" button on the floating menu and a dialog opens displaying the embedded Airtable survey form, responsive across all viewports.

**Independent Test**: On the local dev server, open the tour on desktop, tablet, and mobile viewports. Click the "Feedback" button and verify the dialog opens with the Airtable form fully visible and interactive.

### Implementation for User Story 1

- [x] T010 [US1] Add `feedbackOpen` state and `feedbackButtonRef` to `apps/frontend/src/components/FloatingMenu.jsx`.
- [x] T011 [US1] Add `handleFeedbackOpen` and `handleFeedbackClose` handler functions in `FloatingMenu.jsx`.
- [x] T012 [US1] Add Feedback button to the button group in `FloatingMenu.jsx` (right side, after Gallery button) with: `bg-[#ece83a]` background, `FeedbackIcon`, text "Feedback" (hidden on compact via `compact:hidden`), `aria-label="Open feedback dialog"`, `aria-expanded={feedbackOpen}`, `aria-controls="feedback-dialog"`, `aria-haspopup="dialog"`.
- [x] T013 [US1] Import and render `FeedbackDialog` in `FloatingMenu.jsx` fragment with props: `open={feedbackOpen}`, `onClose={handleFeedbackClose}`, `returnFocusRef={feedbackButtonRef}`, `hidePanel={hidePanel}`.
- [x] T014 [US1] Verify the Feedback button appears on the right side of the floating menu with correct yellow color (#ece83a) on all viewport sizes.

**Checkpoint**: US1 is independently testable - Feedback button visible and opens dialog with Airtable form.

---

## Phase 4: User Story 2 - Visitor closes feedback dialog (Priority: P1)

**Goal**: A visitor can close the feedback dialog using the close button, clicking the backdrop, or pressing Escape. Focus returns to the Feedback button.

**Independent Test**: Open the feedback dialog on each viewport size. Close it using the close button, clicking the backdrop, and pressing Escape. Verify the dialog closes and focus returns to the Feedback button.

### Implementation for User Story 2

- [ ] T015 [US2] Verify close button click in `FeedbackDialog.jsx` calls `onClose` and dialog closes with animation.
- [ ] T016 [US2] Verify backdrop click in `FeedbackDialog.jsx` calls `onClose` and dialog closes with animation.
- [ ] T017 [US2] Verify Escape key press in `FeedbackDialog.jsx` calls `onClose` and dialog closes with animation.
- [ ] T018 [US2] Verify focus returns to `returnFocusRef.current` (Feedback button) after all three close methods in `FeedbackDialog.jsx`.
- [ ] T019 [US2] Test all three close methods on desktop, tablet, and mobile viewports.

**Checkpoint**: US2 is independently testable - dialog closes via all methods and focus restores correctly.

---

## Phase 5: User Story 3 - Feedback button is accessible and visible (Priority: P2)

**Goal**: The "Feedback" button appears on the right side of the floating menu with color #ece83a and is accessible via keyboard navigation and screen readers.

**Independent Test**: Navigate to the floating menu using keyboard (Tab key). Verify the "Feedback" button receives focus, has a visible focus indicator, and can be activated with Enter/Space. Verify screen reader announces "Feedback, button" and "Open feedback dialog".

### Implementation for User Story 3

- [ ] T020 [US3] Verify Feedback button in `FloatingMenu.jsx` has visible focus ring (`focus-visible:ring-2 focus-visible:ring-[#ece83a] focus-visible:outline-none`).
- [ ] T021 [US3] Verify Feedback button in `FloatingMenu.jsx` is keyboard activatable (native button Enter/Space behavior).
- [ ] T022 [US3] Verify screen reader accessibility: `aria-label="Open feedback dialog"`, `aria-expanded`, `aria-controls`, `aria-haspopup="dialog"` on button; `role="dialog"`, `aria-modal`, `aria-labelledby`, `aria-describedby` on dialog.
- [ ] T023 [US3] Test keyboard-only navigation: Tab to Feedback button, Enter to open, Tab within dialog (focus trap), Escape to close, focus returns to button.
- [ ] T024 [US3] Test screen reader announcements (NVDA/JAWS/VoiceOver): button announced as "Feedback, button", dialog title and description announced on open.

**Checkpoint**: US3 is independently testable - button is accessible and visible per requirements.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verify integration with existing FloatingMenu features, test mobile sidebar coverage, run full validation scenarios, and ensure no regressions.

- [ ] T025 [P] Test mobile sidebar coverage: open sidebar on mobile, click Feedback button, verify dialog is not interactive (`aria-hidden="true"` and `inert`), close sidebar, verify dialog becomes interactive.
- [ ] T026 [P] Test reduced motion preference: enable "Reduce motion" in OS, open/close dialog, verify no animations (instant open/close).
- [ ] T027 [P] Run regression tests on existing FloatingMenu features: narration play/pause/mute, transcript open/close, Map button (FloorDirectoryDialog), Gallery button (GalleryDialog).
- [ ] T028 [P] Run all manual validation scenarios from `specs/036-feedback-dialog/quickstart.md` (Scenarios 1-7).
- [ ] T029 [P] Run lint and content validation: `npm run lint` and `npm run verify:content`.
- [ ] T030 [P] Build frontend: `npm run build` and verify no errors.
- [ ] T031 [P] Verify no console errors during all interactions (open, interact with iframe, close via all methods, sidebar coverage, reduced motion).
- [ ] T032 [P] Verify z-index layering: dialog (z-60) appears above sidebar (z-30/z-50) and floating menu (z-25) on tablet/desktop.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; can start immediately.
- **Foundational (Phase 2)**: Depends on Setup (T001-T002). Blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational (T003-T009). It is the MVP slice.
- **User Story 2 (Phase 4)**: Depends on Foundational and US1 (same files).
- **User Story 3 (Phase 5)**: Depends on Foundational and US1 (same button implementation).
- **Polish (Phase 6)**: Depends on all user stories.

### User Story Dependencies

- **US1**: No dependency on US2 or US3.
- **US2**: Depends on US1 (same FeedbackDialog component, verifies close behavior).
- **US3**: Depends on US1 (same Feedback button implementation, verifies accessibility).

### Within Each User Story

- Implement the tasks in order.
- Test manually after each task group using the quickstart scenarios.
- Keep the existing tour functionality working.

### Parallel Opportunities

- Setup: T002 can run in parallel with T001.
- Foundation: T003-T009 can run in parallel (different aspects of FeedbackDialog.jsx).
- US1: T010-T013 must run sequentially (same file FloatingMenu.jsx).
- US2: T015-T019 are verification tasks, can be done together.
- US3: T020-T024 are verification tasks, can be done together.
- Polish: T025-T032 can run in parallel (different verification areas).

---

## Parallel Example: Foundation Phase

```text
Task: "Implement FeedbackDialog.jsx dialog structure: overlay, container, header, iframe container"
Task: "Implement responsive sizing in FeedbackDialog.jsx using Tailwind classes"
Task: "Implement focus management in FeedbackDialog.jsx: focus trap, Escape, backdrop, return focus"
Task: "Implement accessibility attributes in FeedbackDialog.jsx"
Task: "Implement animations in FeedbackDialog.jsx"
Task: "Implement hidePanel prop handling in FeedbackDialog.jsx"
Task: "Implement Airtable iframe in FeedbackDialog.jsx with all preserved attributes"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup (T001-T002).
2. Complete Foundational (T003-T009) - FeedbackDialog fully functional.
3. Complete US1 (T010-T014) - Feedback button integrated and opens dialog.
4. Run the US1 quickstart scenarios (Scenario 1: desktop, Scenario 2: tablet, Scenario 3: mobile).
5. Verify dialog opens with Airtable form on all viewports.

### Incremental Delivery

1. Setup + Foundational → FeedbackDialog component ready and independently testable.
2. US1 → Feedback button integrated, dialog opens on all viewports; test and demo.
3. US2 → All close methods work, focus restores; test and demo.
4. US3 → Accessibility verified; test and demo.
5. Polish → Full regression, sidebar coverage, reduced motion, lint, build.

### Single Developer Strategy

1. Complete T001-T009 (Setup + Foundation) in one session - creates the complete FeedbackDialog.
2. Complete T010-T014 (US1) - integrates button and dialog.
3. Complete T015-T019 (US2) - verifies close behaviors.
4. Complete T020-T024 (US3) - verifies accessibility.
5. Complete T025-T032 (Polish) - full regression and validation.

---

## Notes

- No backend changes required for this feature.
- No new dependencies allowed - uses existing `@mui/icons-material/Feedback`, React, Tailwind.
- Follow KISA rules: max indent level 3, no monolithic blocks >25-30 lines, shallow destructuring only, early returns.
- Mobile-first responsive design using Tailwind prefixes (md:, lg:).
- No React hooks for viewport detection - use CSS media queries only.
- Follow existing dialog patterns (FloorDirectoryDialog, GalleryDialog) for consistency.
- The Airtable iframe URL is hardcoded as provided in the specification.
- No environment variables or configuration changes needed.