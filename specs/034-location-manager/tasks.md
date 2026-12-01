---
description: "Task list for Location Manager Admin Tool implementation"
---

# Tasks: Location Manager Admin Tool

**Input**: Design documents from `/specs/034-location-manager/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Test tasks are included following test-first approach (tests written first, observed failing, then implementation)

**Organization**: Tasks grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Web app**: `apps/backend/src/`, `apps/frontend/src/`
- Paths follow plan.md structure

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 Create backend directory structure for new modules (controllers, models, routes, services, utils, tests under apps/backend/src/)
- [ ] T002 Create frontend directory structure for new modules (pages, components/admin, context, api, lib, tests under apps/frontend/src/)
- [ ] T003 [P] Configure shared floor constants file at apps/frontend/src/lib/floorConstants.js and apps/backend/src/utils/floorConstants.js

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

⚠️ **CRITICAL**: No user story work can begin until this phase is complete

### Database & Models
- [ ] T004 Create FloorCustomization Mongoose model at apps/backend/src/models/FloorCustomization.js with floorId, customName, customTranscript, updatedAt, updatedBy fields and unique index on floorId
- [ ] T005 [P] Extend existing User model (from spec 022) at apps/backend/src/models/User.js to ensure admin role field and password hashing methods exist
- [ ] T006 [P] Create database connection utility check at apps/backend/src/utils/dbHealthCheck.js for MongoDB status

### Auth & Middleware
- [ ] T007 Verify existing admin auth middleware at apps/backend/src/middleware/adminAuth.js protects routes with JWT + admin role check
- [ ] T008 [P] Create transcript loader utility at apps/backend/src/utils/transcriptLoader.js to read default transcripts from /public/transcripts/

### API Structure
- [ ] T009 Create admin routes file at apps/backend/src/routes/adminLocations.js with route definitions for all 3 API contracts
- [ ] T010 Register admin routes in apps/backend/index.js under /api/admin prefix

### Frontend Foundation
- [ ] T011 Create AdminLocationsContext at apps/frontend/src/context/AdminLocationsContext.jsx for state management (floors, loading, saving, errors)
- [ ] T012 [P] Create admin API client at apps/frontend/src/api/adminLocationsApi.js with all 7 endpoint methods
- [ ] T013 [P] Add /admin/locations route to React Router in apps/frontend/src/main.jsx or App.jsx

**Checkpoint**: Foundation ready - user story implementation can now begin in parallel

---

## Phase 3: User Story 1 - Manage Fixed Tour Locations (Priority: P1) 🎯 MVP

**Goal**: Display all 13 fixed floors in correct order with no ability to add/remove/reorder

**Independent Test**: Navigate to /admin/locations and verify all 13 floors displayed in order: Lower ground, Upper ground, First Floor, Second Floor, Third Floor, Fourth Floor, Fifth Floor, Sixth Floor, Seventh Floor, Eighth Floor, Ninth Floor, Tenth Floor, Eleventh Floor. Confirm no add/remove/reorder controls.

### Tests for User Story 1 (Test-First)

- [ ] T014 [P] [US1] Contract test: GET /api/admin/locations returns 13 floors in correct order at apps/backend/src/tests/adminLocations.test.js
- [ ] T015 [P] [US1] Component test: AdminLocations page renders 13 floor rows at apps/frontend/src/tests/AdminLocations.test.jsx

### Implementation for User Story 1

- [ ] T016 [P] [US1] Implement GET /api/admin/locations controller at apps/backend/src/controllers/adminLocationsController.js (listFloors method)
- [ ] T017 [US1] Implement floorService.getAllFloorsWithCustomizations at apps/backend/src/services/floorService.js (merges constants with DB customizations)
- [ ] T018 [US1] Create AdminLocations page at apps/frontend/src/pages/AdminLocations.jsx with floor list layout
- [ ] T019 [US1] Create FloorEditor component at apps/frontend/src/components/admin/FloorEditor.jsx (read-only view for US1)
- [ ] T020 [US1] Wire AdminLocations page to context and API (load floors on mount)
- [ ] T021 [US1] Add responsive floor list styling (mobile stack, desktop table) using Tailwind
- [ ] T022 [US1] Add keyboard navigation and focus management to floor list

**Checkpoint**: User Story 1 fully functional and independently testable

---

## Phase 4: User Story 2 - Edit Floor Name and Transcript (Priority: P1) 🎯 MVP

**Goal**: Edit floor name and transcript with explicit Save/Reset per floor, persistence across reloads

**Independent Test**: Edit a floor's name and transcript, click Save, reload page, verify changes persist. Click Reset, verify transcript reverts to default.

### Tests for User Story 2 (Test-First)

- [ ] T023 [P] [US2] Contract test: PUT /api/admin/locations/:floorId saves custom name/transcript at apps/backend/src/tests/adminLocations.test.js
- [ ] T024 [P] [US2] Contract test: POST /api/admin/locations/:floorId/reset clears custom transcript at apps/backend/src/tests/adminLocations.test.js
- [ ] T025 [P] [US2] Contract test: GET /api/admin/locations/:floorId/transcript/default returns file content at apps/backend/src/tests/adminLocations.test.js
- [ ] T026 [P] [US2] Component test: FloorEditor save/reset actions persist at apps/frontend/src/tests/FloorEditor.test.jsx

### Implementation for User Story 2

- [ ] T027 [P] [US2] Implement PUT /api/admin/locations/:floorId controller at apps/backend/src/controllers/adminLocationsController.js (updateFloor method)
- [ ] T028 [P] [US2] Implement POST /api/admin/locations/:floorId/reset controller at apps/backend/src/controllers/adminLocationsController.js (resetFloorTranscript method)
- [ ] T029 [P] [US2] Implement GET /api/admin/locations/:floorId/transcript/default controller at apps/backend/src/controllers/adminLocationsController.js (getDefaultTranscript method)
- [ ] T030 [US2] Implement floorService.updateFloorCustomization at apps/backend/src/services/floorService.js
- [ ] T031 [US2] Implement floorService.resetFloorTranscript at apps/backend/src/services/floorService.js
- [ ] T032 [US2] Implement floorService.getDefaultTranscript at apps/backend/src/services/floorService.js (uses transcriptLoader)
- [ ] T033 [US2] Enhance FloorEditor component with editable name/transcript fields, Save/Reset buttons at apps/frontend/src/components/admin/FloorEditor.jsx
- [ ] T034 [US2] Add form validation (name max 100 chars, transcript max 50000 chars) in FloorEditor
- [ ] T035 [US2] Connect FloorEditor save/reset to AdminLocationsContext and API client
- [ ] T036 [US2] Add unsaved changes indicator (isDirty state) per floor
- [ ] T037 [US2] Add success/error toast notifications for save/reset actions
- [ ] T038 [US2] Ensure Reset button behavior: clears custom transcript, loads default for floors with defaults, empties for floors without

**Checkpoint**: User Story 2 fully functional and independently testable

---

## Phase 5: User Story 3 - View Backend Status (Priority: P2)

**Goal**: Display 3 backend health indicators (MongoDB, Analytics Indexes, API) with real-time status

**Independent Test**: Open Location Manager and verify three status indicators show current states. Simulate DB disconnect, verify error state.

### Tests for User Story 3 (Test-First)

- [ ] T039 [P] [US3] Contract test: GET /api/admin/status returns all 3 fields with valid values at apps/backend/src/tests/adminStatus.test.js
- [ ] T040 [P] [US3] Component test: BackendStatus displays 3 indicators with correct colors at apps/frontend/src/tests/BackendStatus.test.jsx

### Implementation for User Story 3

- [ ] T041 [P] [US3] Implement GET /api/admin/status controller at apps/backend/src/controllers/adminLocationsController.js (getBackendStatus method)
- [ ] T042 [US3] Implement statusService.getBackendStatus at apps/backend/src/services/statusService.js (checks mongoose connection, analytics indexes)
- [ ] T043 [US3] Create BackendStatus component at apps/frontend/src/components/admin/BackendStatus.jsx with 3 indicator cards
- [ ] T044 [US3] Add status polling (every 30s) and manual refresh in AdminLocationsContext
- [ ] T045 [US3] Style status indicators: green (connected/ensured/running), yellow (connecting), red (disconnected/missing/error/degraded)
- [ ] T046 [US3] Add "Last checked" timestamp display
- [ ] T047 [US3] Add error handling for status check failures (show retry button)
- [ ] T048 [US3] Integrate BackendStatus into AdminLocations page layout

**Checkpoint**: User Story 3 fully functional and independently testable

---

## Phase 6: User Story 4 - Manage Admin Account Settings (Priority: P2)

**Goal**: Update username, email, password with current password verification

**Independent Test**: Update username/email/password in settings, verify changes persist and work for subsequent logins. Verify current password required, email validation works.

### Tests for User Story 4 (Test-First)

- [ ] T049 [P] [US4] Contract test: GET /api/admin/settings returns current user at apps/backend/src/tests/adminSettings.test.js
- [ ] T050 [P] [US4] Contract test: PUT /api/admin/settings updates username with current password at apps/backend/src/tests/adminSettings.test.js
- [ ] T051 [P] [US4] Contract test: PUT /api/admin/settings updates email with validation at apps/backend/src/tests/adminSettings.test.js
- [ ] T052 [P] [US4] Contract test: PUT /api/admin/settings updates password with current password at apps/backend/src/tests/adminSettings.test.js
- [ ] T053 [P] [US4] Contract test: PUT /api/admin/settings returns 401 for wrong current password at apps/backend/src/tests/adminSettings.test.js
- [ ] T054 [P] [US4] Contract test: PUT /api/admin/settings returns 409 for duplicate username/email at apps/backend/src/tests/adminSettings.test.js
- [ ] T055 [P] [US4] Component test: AdminSettings form validation and submission at apps/frontend/src/tests/AdminSettings.test.jsx

### Implementation for User Story 4

- [ ] T056 [P] [US4] Implement GET /api/admin/settings controller at apps/backend/src/controllers/adminSettingsController.js (getSettings method)
- [ ] T057 [P] [US4] Implement PUT /api/admin/settings controller at apps/backend/src/controllers/adminSettingsController.js (updateSettings method)
- [ ] T058 [US4] Implement adminSettingsService.updateAdminSettings at apps/backend/src/services/adminSettingsService.js (validates current password, checks uniqueness, hashes new password)
- [ ] T059 [US4] Create AdminSettings component at apps/frontend/src/components/admin/AdminSettings.jsx with form fields (username, email, current password, new password)
- [ ] T060 [US4] Add form validation: email format, username pattern, password min 8 chars, current password required
- [ ] T061 [US4] Connect AdminSettings to context and API client
- [ ] T062 [US4] Handle JWT token refresh on username/email change (update stored token, refresh user context)
- [ ] T063 [US4] Add success/error handling with toast notifications
- [ ] T064 [US4] Integrate AdminSettings into AdminLocations page (collapsible section)

**Checkpoint**: User Story 4 fully functional and independently testable

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [ ] T065 [P] Update API documentation in docs/ (if exists) with new admin endpoints
- [ ] T066 Code cleanup: remove console.logs, ensure consistent error handling patterns
- [ ] T067 [P] Add unit tests for transcriptLoader utility at apps/backend/src/tests/transcriptLoader.test.js
- [ ] T068 [P] Add unit tests for floorService at apps/backend/src/tests/floorService.test.js
- [ ] T069 [P] Add unit tests for adminSettingsService at apps/backend/src/tests/adminSettingsService.test.js
- [ ] T070 Run quickstart.md validation scenarios (all 15 scenarios)
- [ ] T071 Run full test suite: `npm --prefix apps/backend run test` and `npm --prefix apps/frontend run test`
- [ ] T072 Run lint: `npm run lint` - must pass with 0 errors
- [ ] T073 Verify responsive design at mobile (375px), tablet (768px), desktop (1440px) viewports
- [ ] T074 Verify keyboard accessibility (Tab navigation, Enter/Space on buttons, focus visible)
- [ ] T075 Test concurrent admin edits (last-save-wins behavior)
- [ ] T076 Test transcript file missing edge case (shows empty default)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories
- **User Stories (Phase 3-6)**: All depend on Foundational phase completion
  - US1 and US2 (both P1) can proceed in parallel after Foundational
  - US3 and US4 (both P2) can proceed in parallel after Foundational
  - Or sequentially: US1 → US2 → US3 → US4
- **Polish (Phase 7)**: Depends on all desired user stories being complete

### User Story Dependencies

- **User Story 1 (P1)**: Can start after Foundational (Phase 2) - No dependencies on other stories
- **User Story 2 (P1)**: Can start after Foundational (Phase 2) - May integrate with US1 but should be independently testable
- **User Story 3 (P2)**: Can start after Foundational (Phase 2) - No dependencies on US1/US2
- **User Story 4 (P2)**: Can start after Foundational (Phase 2) - No dependencies on US1/US2/US3

### Within Each User Story

- Tests (if included) MUST be written and FAIL before implementation
- Models before services
- Services before controllers/endpoints
- Core implementation before integration
- Story complete before moving to next priority

### Parallel Opportunities

- All Setup tasks marked [P] can run in parallel
- All Foundational tasks marked [P] can run in parallel (within Phase 2)
- Once Foundational phase completes, all user stories can start in parallel (if team capacity allows)
- All tests for a user story marked [P] can run in parallel
- Models within a story marked [P] can run in parallel
- Different user stories can be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Launch all tests for User Story 1 together:
Task: "Contract test: GET /api/admin/locations returns 13 floors in correct order at apps/backend/src/tests/adminLocations.test.js"
Task: "Component test: AdminLocations page renders 13 floor rows at apps/frontend/src/tests/AdminLocations.test.jsx"

# Launch all models/services for User Story 1 together:
Task: "Implement floorService.getAllFloorsWithCustomizations at apps/backend/src/services/floorService.js"
```

## Parallel Example: User Story 2

```bash
# Launch all contract tests for User Story 2 together:
Task: "Contract test: PUT /api/admin/locations/:floorId saves custom name/transcript"
Task: "Contract test: POST /api/admin/locations/:floorId/reset clears custom transcript"
Task: "Contract test: GET /api/admin/locations/:floorId/transcript/default returns file content"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL - blocks all stories)
3. Complete Phase 3: User Story 1
4. Complete Phase 4: User Story 2
5. **STOP and VALIDATE**: Test US1 + US2 independently (core floor management works)
6. Deploy/demo if ready

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready
2. Add User Story 1 → Test independently → Deploy/Demo (floor list works)
3. Add User Story 2 → Test independently → Deploy/Demo (full floor editing works)
4. Add User Story 3 → Test independently → Deploy/Demo (backend status visible)
5. Add User Story 4 → Test independently → Deploy/Demo (admin settings work)
6. Each story adds value without breaking previous stories

### Parallel Team Strategy

With multiple developers:

1. Team completes Setup + Foundational together
2. Once Foundational is done:
   - Developer A: User Story 1 (floor list display)
   - Developer B: User Story 2 (floor editing)
   - Developer C: User Story 3 (backend status)
   - Developer D: User Story 4 (admin settings)
3. Stories complete and integrate independently

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Each user story should be independently completable and testable
- Verify tests fail before implementing
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
- Avoid: vague tasks, same file conflicts, cross-story dependencies that break independence