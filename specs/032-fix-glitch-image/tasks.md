# Tasks: Fix glitch.png Image 404 on Vercel

**Input**: Design documents from `/specs/032-fix-glitch-image/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are OPTIONAL - only include them if explicitly requested in the feature specification. This feature makes a single static-asset relocation and CSS reference update; no new source code is added, so no new test files are required. Validation is via the quickstart scenarios plus the existing frontend lint/test suite.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `apps/frontend/src/`, `apps/frontend/public/`, root `vercel.json`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the existing project state before making the static-asset change.

- [ ] T001 Confirm existing frontend structure: Vite config, apps/frontend/src/index.css, apps/frontend/public/, and root vercel.json (apps/frontend/vite.config.js, apps/frontend/src/index.css, apps/frontend/public/, root/vercel.json)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Confirm glitch.png source locations and current CSS references exist before relocation.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T002 Confirm glitch.png exists at src/assets/glitch.png and public/glitch.png, and that src/index.css references url('glitch.png') at lines 145, 189, 254 (apps/frontend/src/assets/glitch.png, apps/frontend/public/glitch.png, apps/frontend/src/index.css)

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - Visitor sees glitch.png image without a 404 (Priority: P1) 🎯 MVP

**Goal**: A visitor browsing the CIIT virtual campus tour sees the glitch.png branding image where it appears in the tour. The image loads and displays correctly instead of showing a broken-image placeholder or a 404 error.

**Independent Test**: Open the deployed campus tour on Vercel at any page that references glitch.png and confirm the image renders (not a broken image icon or 404 error).

### Implementation for User Story 1

- [X] T003 [P] [US1] Copy glitch.png to apps/frontend/public/assets/glitch.png so it is served at /assets/glitch.png (apps/frontend/public/assets/glitch.png)
- [X] T004 [P] [US1] Update apps/frontend/src/index.css to reference url('/assets/glitch.png') at all 3 locations (lines 145, 189, 254), replacing url('glitch.png') (apps/frontend/src/index.css)
- [X] T005 [US1] Verify glitch.png serves at /assets/glitch.png via the dev server (per quickstart.md Scenario 1)
- [X] T006 [P] [US1] Verify campus tour page displays glitch.png without a broken image (per quickstart.md Scenario 2)
- [X] T007 [P] [US1] Verify page refresh preserves the glitch.png image (per quickstart.md Scenario 3)

**Checkpoint**: At this point, User Story 1 is fully functional and testable independently

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: Validation that affects the whole feature (lint, tests, production build, quickstart).

- [X] T008 [P] Run frontend lint and confirm no errors (npm --prefix apps/frontend run lint)
- [X] T009 [P] Run the frontend test suite and confirm no new failures (npm --prefix apps/frontend run test)
- [X] T010 [P] Run the production build and confirm glitch.png is included and built CSS references /assets/glitch.png (per quickstart.md Scenarios 4 and 5)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Foundational phase completion
- **Polish (Final Phase)**: Depends on User Story 1 completion

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories. MVP scope.

### Within User Story 1

- Core implementation (T003, T004) before verification (T005, T006, T007)
- Story complete before moving to Polish phase
- Verification tasks reference quickstart.md scenarios

### Parallel Opportunities

- T003 and T004 (US1 implementation) can run in parallel (different files: public/assets/glitch.png vs src/index.css)
- T006 and T007 (US1 verification) can run in parallel with each other
- T008, T009, T010 (Polish) can run in parallel with each other

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - confirms asset locations and CSS references)
3. Complete Phase 3: User Story 1 (T003/T004 implementation, then T005/T006/T007 verification)
4. **STOP and VALIDATE**: Test User Story 1 independently via quickstart.md Scenarios 1-3
5. Deploy/demo if ready

### Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- No new test files are created: validation uses the existing quickstart.md scenarios plus the existing frontend lint/test suite
- Commit after each task or logical group
- Stop at any checkpoint to validate the story independently
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break independence
