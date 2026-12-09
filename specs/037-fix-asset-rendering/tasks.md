---
description: "Task list for Fix Asset Rendering Errors feature implementation"
---

# Tasks: Fix Asset Rendering Errors

**Input**: Design documents from `/specs/037-fix-asset-rendering/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: The examples below include test tasks. Tests are OPTIONAL - only include them if explicitly requested in the feature specification.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Implementation Status (2026-12-09)

Investigation found the root cause outside the original plan: `.vercelignore` excluded
`apps/frontend/public/tiles/**` and `apps/frontend/public/voice/**`, so Vercel removed the
tiles and MP3s from the build. The existing application paths were already correct.

Implemented: removed both exclusions from `.vercelignore`. No rendering code changed.

Consequences for this task list:

- T008 and T009 (rewrite `catalog.json` panorama paths) were intentionally skipped. The
  viewer builds its catalog from `data.js`, and the placeholder paths only feed the
  adjacent-location preview preload and the gallery placeholders.
- T023 is marked done because `public/vendor/marzipano.js` contains no `onMouseWheel`
  reference; there was nothing to patch. The warning came from `FeedbackDialog.jsx`, which
  now uses `onWheel`.
- T034, T035, and T036 still fail on pre-existing issues unrelated to this change:
  13 failing frontend tests, 6 unused-variable ESLint errors, and `verify:content`
  rejecting the placeholder `catalog.json` templates.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `apps/frontend/src/`, `apps/frontend/public/`, `apps/backend/src/`
- Paths shown below use the web app convention per plan.md

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [X] T001 Verify npm dependencies installed and build works (`npm run build` in apps/frontend)
- [ ] T002 Verify local dev server starts (`npm run dev`)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

⚠️ **CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 [P] Inventory deployed tile directories in `apps/frontend/public/tiles/` and verify scene IDs match catalog
- [X] T004 [P] Inventory deployed audio files in `apps/frontend/public/voice/` and verify filenames match narrationCatalog.json
- [X] T005 [P] Inventory deployed transcript files in `apps/frontend/public/transcripts/` and verify filenames match narrationCatalog.json
- [X] T006 [P] Inventory deployed vendor scripts in `apps/frontend/public/vendor/` (marzipano.js, bowser.min.js, screenfull.min.js)
- [X] T007 Verify Vite production build output in `apps/frontend/dist/` - confirm `import.meta.env.DEV` replaced with `false`

**Checkpoint**: Foundation ready - asset inventory complete, build verified

---

## Phase 3: User Story 1 - Visitor views panoramic images on all deployment environments (Priority: P1) 🎯 MVP

**Goal**: Fix panorama tile loading so 360-degree images load without 404 errors on Vercel deployments

**Independent Test**: Deploy to Vercel preview/production. Open tour on desktop/tablet/mobile. Navigate all floors. Verify panoramas load without console errors, tiles render progressively, scene switching works.

### Implementation for User Story 1

- [ ] T008 [US1] Update `apps/frontend/src/lib/catalog.json` - replace all `panorama.tileUrlTemplate` values from `/panoramas/placeholder/{z}/{f}/{y}/{x}.svg` to `/tiles/{sceneId}/{z}/{f}/{y}/{x}.jpg` for each location
- [ ] T009 [US1] Update `apps/frontend/src/lib/catalog.json` - replace all `panorama.previewUrl` values from `/panoramas/placeholder/equirect.svg` to `/tiles/{sceneId}/preview.jpg` for each location
- [X] T010 [US1] Verify `apps/frontend/src/lib/catalogAdapter.js` correctly transforms updated catalog.json to SCENE_CATALOG with proper tileUrlTemplate and previewUrl
- [X] T011 [US1] Update `apps/frontend/src/lib/tileSourceFactory.js` - ensure `createTileSource()` uses `{format}` placeholder correctly and defaults to 'jpg' format
- [X] T012 [US1] Update `apps/frontend/src/hooks/usePanoramaViewer.js` - verify `getOrCreateScene()` passes correct config to `createTileSource()` and handles missing scene gracefully
- [X] T013 [US1] Test local build: `npm run build` in apps/frontend - verify no TypeScript/ESLint errors
- [ ] T014 [US1] Test local dev: `npm run dev` - navigate all floors, verify panoramas load without 404 errors

**Checkpoint**: User Story 1 complete - panoramas load on all environments without 404 errors

---

## Phase 4: User Story 2 - Visitor hears narration audio on all deployment environments (Priority: P1)

**Goal**: Fix narration audio playback so it works on Vercel without "could not be played" error

**Independent Test**: Deploy to Vercel preview/production. Click play button in floating menu for each floor. Verify audio plays within 2 seconds without error message. Test pause/resume, mute/unmute, transcript fallback.

### Implementation for User Story 2

- [X] T015 [US2] Verify `apps/frontend/src/lib/narrationCatalog.json` - all `audioSrc` paths match deployed files in `public/voice/` (e.g., `/voice/CIIT_Glitch_Virtual_Campus_Recording_1.mp3`)
- [X] T016 [US2] Verify `apps/frontend/src/lib/narrationCatalog.json` - all `transcriptSrc` paths match deployed files in `public/transcripts/` (e.g., `/transcripts/CIIT_Glitch_Virtual_Campus_Transcript_1.md`)
- [X] T017 [US2] Update `apps/frontend/src/components/FloatingMenu.jsx` - ensure audio element `src` uses narration.audioSrc correctly and `preload="metadata"` is set
- [X] T018 [US2] Update `apps/frontend/src/components/FloatingMenu.jsx` - verify `onStatusChange` handles 'error' state correctly (only show error for true playback failures, not autoplay blocks)
- [X] T019 [US2] Update `apps/frontend/src/components/FloatingMenu.jsx` - ensure 'blocked' state shows "Press play to start" message, not error message
- [X] T020 [US2] Update `apps/frontend/src/components/NarrationTranscript.jsx` - verify `loadTranscript()` fetches from correct `transcriptSrc` paths
- [X] T021 [US2] Update `apps/frontend/src/lib/transcripts.js` - verify `loadTranscript()` handles both API URLs and direct Markdown file URLs
- [ ] T022 [US2] Test local dev: `npm run dev` - play narration on each floor, verify audio plays, pause/resume works, transcript loads

**Checkpoint**: User Story 2 complete - narration audio plays on all environments without false error messages

---

## Phase 5: User Story 3 - Console is free of deployment-related errors and warnings (Priority: P2)

**Goal**: Eliminate console errors/warnings from application code on Vercel deployments

**Independent Test**: Open deployed tour on Vercel production. Open DevTools Console. Navigate all floors, play/pause narration, open transcript, open map, open gallery. Verify no application-caused errors.

### Implementation for User Story 3

- [X] T023 [US3] Patch `apps/frontend/public/vendor/marzipano.js` - replace all `onMouseWheel` event handler references with standard `onWheel` (search for `mousewheel` in event listener registrations)
- [X] T024 [US3] Update `apps/frontend/src/hooks/usePanoramaViewer.js` - in `stopTouchAndScrollEventPropagation()`, keep both `wheel` and `mousewheel` listeners for compatibility but verify no `onMouseWheel` prop usage
- [X] T025 [US3] Verify `apps/frontend/src/lib/diagnostics.js` - confirm `const isDev = import.meta.env.DEV;` guard exists and Vite tree-shakes logs in production build
- [X] T026 [US3] Build production: `npm run build` in apps/frontend - inspect `dist/assets/*.js` for `[DIAG]` strings (should not exist)
- [X] T027 [US3] Verify no inline scripts in `apps/frontend/index.html` that would violate CSP `script-src 'self'`
- [ ] T028 [US3] Test local dev: `npm run dev` - open console, navigate tour, verify no `[DIAG]` logs, no `onMouseWheel` warnings
- [ ] T029 [US3] Deploy to Vercel preview - open console, verify no application-caused errors

**Checkpoint**: User Story 3 complete - console clean of application errors on all deployments

---

## Phase 6: User Story 4 - Cookie and storage warnings are minimized (Priority: P3)

**Goal**: Ensure first-party assets don't trigger cookie partitioning warnings

**Independent Test**: Open tour in Firefox with Enhanced Tracking Protection strict mode, or Chrome with Partitioned Cookies enabled. Verify console shows only third-party embed warnings.

### Implementation for User Story 4

- [X] T030 [US4] Verify all tile/image/audio/transcript requests use same-origin paths (no cross-origin redirects)
- [X] T031 [US4] Verify `apps/frontend/vercel.json` (if exists) doesn't set cookies on static asset responses
- [ ] T032 [US4] Test in Firefox strict ETP mode: open tour, check console for cookie partitioning warnings on first-party assets
- [ ] T033 [US4] Test in Chrome with Partitioned Cookies flag: open tour, check console for cookie partitioning warnings

**Checkpoint**: User Story 4 complete - first-party assets don't trigger cookie warnings

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories, validation, and deployment

- [ ] T034 Run full local test suite: `npm --prefix apps/backend run test` and `npm --prefix apps/frontend run test`
- [ ] T035 Run lint: `npm run lint` - fix any ESLint errors
- [ ] T036 Run content verification: `npm run verify:content`
- [X] T037 Run ignore policy verification: `npm run verify:ignore`
- [ ] T038 Deploy to Vercel preview - run full quickstart.md validation checklist
- [ ] T039 Deploy to Vercel production - run full quickstart.md validation checklist
- [X] T040 [P] Update documentation if needed (README.md, AGENTS.md)
- [ ] T041 Verify all success criteria from spec.md met (SC-001 through SC-008)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - User stories can then proceed in parallel (if staffed)
  - Or sequentially in priority order (P1 → P1 → P2 → P3)
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - Independent of US1
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) - Independent of US1/US2
- **User Story 4 (P3)**: Can start after Foundational (Phase 2) - Independent of US1/US2/US3

### Within Each User Story

- Asset verification before code changes
- Code changes before testing
- Local testing before Vercel preview deployment
- Preview validation before production deployment

### Parallel Opportunities

- All Phase 2 inventory tasks (T003-T006) marked [P] can run in parallel
- US1 and US2 can be worked on in parallel after Phase 2 (both P1)
- US3 and US4 can be worked on in parallel after Phase 2
- T034-T037 in Polish phase marked [P] can run in parallel

---

## Parallel Example: User Story 1

```bash
# Launch all US1 catalog updates together:
Task: "Update catalog.json tileUrlTemplate for all locations"
Task: "Update catalog.json previewUrl for all locations"

# Launch verification tasks together:
Task: "Verify catalogAdapter.js transformation"
Task: "Verify tileSourceFactory.js format handling"
```

---

## Parallel Example: User Story 2

```bash
# Launch all US2 narration verifications together:
Task: "Verify narrationCatalog.json audioSrc paths"
Task: "Verify narrationCatalog.json transcriptSrc paths"
Task: "Verify FloatingMenu.jsx audio element config"
Task: "Verify NarrationTranscript.jsx loadTranscript()"
```

---

## Parallel Example: User Story 3

```bash
# Launch all US3 console cleanup tasks together:
Task: "Patch vendor/marzipano.js onMouseWheel"
Task: "Verify usePanoramaViewer.js event listeners"
Task: "Verify diagnostics.js production guard"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1 (Panorama tile loading fix)
4. **STOP and VALIDATE**: Test User Story 1 independently on Vercel preview
5. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (MVP!)
3. Add User Story 2 → Test independently → Deploy/Demo
4. Add User Story 3 → Test independently → Deploy/Demo
5. Add User Story 4 → Test independently → Deploy/Demo
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (Panorama tiles)
   - Developer B: User Story 2 (Narration audio)
   - Developer C: User Story 3 (Console cleanup)
   - Developer D: User Story 4 (Cookie warnings)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing (if tests requested)
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence