# Tasks: Fix Vercel Admin Login

**Input**: Design documents from `/specs/035-fix-vercel-admin-login/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Required by Constitution Principle III. Add regression coverage for the production API origin, safe response parsing, startup configuration, and session behavior.

**Organization**: Tasks are grouped by user story so each story can be implemented and tested independently.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`, `US3`)
- Every task includes an exact repository-relative file path or an external deployment location.

## Path Conventions

- Backend: `apps/backend/`
- Frontend: `apps/frontend/`
- Feature documentation: `specs/035-fix-vercel-admin-login/`
- Repository documentation: `docs/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Add the deployment contract and environment documentation that the stories depend on.

- [X] T001 Create `render.yaml` at the repository root with a Render web service for `apps/backend`: runtime `node`, build command `npm install`, start command `npm start`, health check `/api/health`, and `sync: false` placeholders for `MONGODB_URI`, `MONGODB_NAME`, `JWT_SECRET`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `NODE_ENV`, and `CORS_ORIGINS`.
- [X] T002 [P] Update `apps/backend/.env.example` to document that production requires `NODE_ENV=production`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, and that `CORS_ORIGINS` accepts comma-separated preview origins. Do not add real values.
- [X] T003 [P] Update `apps/frontend/.env.example` with a commented production example for `VITE_API_BASE_URL` and a note that the value is read at build time and must not include a trailing slash.
- [X] T004 [P] Create `docs/deployment.md` from `specs/035-fix-vercel-admin-login/contracts/deployment-config.md`: topology, required settings, Render and Vercel steps, CORS/cookie notes, Node version, and troubleshooting.
- [X] T005 [P] Add a Deployment section to `README.md` linking `docs/deployment.md` and naming `VITE_API_BASE_URL`, `MONGODB_URI`, and the token-signing settings as deployment prerequisites.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Shared API helpers and startup validation. No user story can be verified in production without these.

**⚠️ CRITICAL**: Complete this phase before starting any user story.

### Tests for the Foundation

- [X] T006 [P] Add failing tests in `apps/frontend/src/tests/api.test.js` for `normalizeApiBaseUrl` (whitespace and trailing-slash removal), `validateProductionApiBaseUrl` (missing value, non-HTTPS value, valid HTTPS value), and `readJson` (valid JSON, HTML 404 body, empty body, malformed JSON).
- [X] T007 [P] Add failing startup tests in `apps/backend/tests/startup.test.js` for missing `MONGODB_NAME`, missing `ACCESS_TOKEN_SECRET`, and missing `REFRESH_TOKEN_SECRET`; assert exit code `1`, the named setting in stderr, no listening message, and no secret value in output.

### Implementation for the Foundation

- [X] T008 [P] Implement `normalizeApiBaseUrl`, `validateProductionApiBaseUrl`, and `readJson` in `apps/frontend/src/lib/api.js`; keep `getApiBaseUrl` and `buildApiUrl` backward compatible and accept an optional environment object for tests.
- [X] T009 Use `validateProductionApiBaseUrl` in `apps/frontend/vite.config.js` when `process.env.VERCEL === '1'` and the mode is production; fail the build with a clear message when `VITE_API_BASE_URL` is missing or does not use HTTPS.
- [X] T010 [P] In `apps/backend/index.js`, validate `MONGODB_NAME`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET` alongside the existing `MONGODB_URI` and `JWT_SECRET` checks before `app.listen()`; log only the missing key and exit with code `1` outside test mode.

**Checkpoint**: Shared helpers and startup validation are ready. User stories can begin.

---

## Phase 3: User Story 1 - Admin signs in on the deployed site (Priority: P1) 🎯 MVP

**Goal**: An administrator submits valid credentials on the deployed site and reaches the dashboard. Invalid or unreachable backend responses show a readable message instead of a JSON parse error.

**Independent Test**: In a clean browser session on the production URL, submit valid credentials and confirm the dashboard loads. Submit invalid credentials and confirm a readable message. Mock an HTML 404 response and confirm the page shows a service-unavailable message without `Unexpected token 'T'`.

### Tests for User Story 1

- [X] T011 [P] [US1] Add the HTML-404 login regression test in `apps/frontend/src/tests/AdminLoginPage.test.jsx`; mock `response.text()` with Vercel's HTML page, assert the service-unavailable message appears, and update the existing login mocks to provide `text()` JSON bodies instead of only `json()`.

### Implementation for User Story 1

- [X] T012 [US1] Update `apps/frontend/src/context/AuthContext.jsx` `login` to parse with `readJson`; throw `Unable to reach the admin service. Please try again later.` for non-JSON or network failures, preserve JSON `error.message` values, and keep the tab-session marker behavior unchanged.

**Checkpoint**: The login path is independently testable. US1 is the MVP slice.

---

## Phase 4: User Story 2 - Admin session survives reload and logout works (Priority: P2)

**Goal**: An authenticated administrator reloads the page and remains signed in. Signing out clears the session and protected pages.

**Independent Test**: Sign in on the production URL, reload, and confirm the dashboard remains accessible. Sign out, open `/admin` directly, and confirm the login page appears. Mock a non-JSON session response and confirm the frontend clears the tab-session marker without a parse error.

### Tests for User Story 2

- [X] T013 [P] [US2] Add session and logout tests in `apps/frontend/src/tests/AuthContext.test.jsx`: a non-JSON `GET /api/admin/session` response clears the tab-session marker, and logout clears the marker and in-memory user even when the request rejects.
- [X] T014 [P] [US2] Add backend tests in `apps/backend/tests/Auth.test.js`: `GET /api/admin/session` without a cookie returns `401` JSON, and `POST /api/admin/logout` clears both `refreshToken` and `token` cookies with the expected options.

### Implementation for User Story 2

- [X] T015 [US2] Update `apps/frontend/src/context/AuthContext.jsx` `checkSession` to use `readJson`; treat non-JSON or failed responses as signed out, clear the tab-session marker, and keep `logout` cleanup-first in its `finally` block.

**Checkpoint**: Login, session restore, and logout work independently.

---

## Phase 5: User Story 3 - All backend-dependent features use the deployed backend (Priority: P3)

**Goal**: Every backend request in production reaches the configured backend origin. Gallery, transcripts, floor states, health, and analytics degrade with a clear message when the backend is unavailable.

**Independent Test**: On the production URL, open the gallery manager, public transcript surfaces, and analytics panel and confirm every `/api/*` request targets the backend origin. Stop the backend and confirm the tour remains usable with non-blocking unavailable feedback.

### Tests for User Story 3

- [X] T016 [P] [US3] Add `apps/frontend/src/tests/apiClients.test.js` covering `fetchGalleries`, `fetchGallery`, `fetchHealth`, `fetchAnalyticsSummary`, `adminLocationsApi.getFloors`, `fetchTranscript`, and `fetchFloorStates`; stub production environment values and assert requests use the configured origin and non-JSON responses fail with readable errors.

### Implementation for User Story 3

- [X] T017 [P] [US3] Update `apps/frontend/src/api/gallery.js` to build every request URL with `buildApiUrl`; keep the existing safe `readPayload` behavior.
- [X] T018 [P] [US3] Update `apps/frontend/src/api/client.js` to build health and analytics URLs with `buildApiUrl` and parse responses with `readJson`; preserve the `unauthorised` and `server-error` codes used by `AnalyticsPanel`.
- [X] T019 [P] [US3] Update `apps/frontend/src/api/adminLocationsApi.js` `parseResponse` to use `readJson` and throw a readable message for non-JSON or empty bodies.
- [X] T020 [P] [US3] Update `apps/frontend/src/api/publicTranscripts.js` to use `readJson` for both transcript endpoints and keep the `404`-returns-`null` behavior.
- [X] T021 [P] [US3] Update `apps/frontend/src/api/floorStates.js` to use `readJson` and throw `Failed to load floor availability.` for non-JSON responses.
- [X] T022 [US3] Replace any remaining literal `/api` fetch paths in `apps/frontend/src/context/AuthContext.jsx` and `apps/frontend/src/lib/analytics.js` with `buildApiUrl`; confirm all production API calls use the shared helper.
- [X] T023 [US3] Add a non-blocking gallery sync failure message in `apps/frontend/src/components/admin/GalleryManagerPanel.jsx` while keeping the local gallery usable; verify `AnalyticsPanel` already shows its error and retry state.

**Checkpoint**: All API-dependent surfaces use the configured backend and degrade gracefully.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Deploy, verify end to end, and document the production configuration.

- [ ] T024 [P] Deploy the backend to Render using `render.yaml`; set `MONGODB_URI` from Vercel's `STORAGE_MONGO_URI`, `MONGODB_NAME`, `JWT_SECRET`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, and `NODE_ENV=production`; verify `GET /api/health` and `GET /welcome`.
- [ ] T025 [P] Set `VITE_API_BASE_URL` in Vercel Production and Preview environments, add any preview origins to `CORS_ORIGINS`, and redeploy the frontend.
- [ ] T026 [P] Run backend tests from the repository root: `npm --prefix apps/backend run test`.
- [ ] T027 [P] Run frontend tests from the repository root: `npm --prefix apps/frontend run test`.
- [ ] T028 [P] Run lint and content validation from the repository root: `npm run lint` and `npm run verify:content`.
- [ ] T029 [P] Build the frontend with a production API origin: set `VITE_API_BASE_URL` and run `npm run build` from the repository root.
- [ ] T030 Run every scenario in `specs/035-fix-vercel-admin-login/quickstart.md` against the deployed environment, including login, invalid credentials, reload, logout, gallery, transcripts, analytics, backend outage, and missing-build-config behavior.
- [ ] T031 [P] Verify no secrets appear in `apps/frontend/dist` or tracked files with `git grep`/`Select-String`; confirm the built client contains the public backend origin but no connection string, signing key, or password.
- [ ] T032 [P] Verify no literal `/api` fetch paths remain outside tests using `Select-String` in `apps/frontend/src`.
- [ ] T033 Record any deployment-specific commands or caveats discovered during validation in `docs/deployment.md`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies; can start immediately.
- **Foundational (Phase 2)**: Depends on Setup. Blocks all user stories.
- **User Story 1 (Phase 3)**: Depends on Foundational. It is the MVP slice.
- **User Story 2 (Phase 4)**: Depends on Foundational and follows US1 because both modify `apps/frontend/src/context/AuthContext.jsx`.
- **User Story 3 (Phase 5)**: Depends on Foundational. It can run in parallel with US1/US2 because it touches different API and component files, except `AuthContext.jsx` in T022.
- **Polish (Phase 6)**: Depends on all desired user stories and deployment access.

### User Story Dependencies

- **US1**: No dependency on US2 or US3.
- **US2**: Uses the same `AuthContext.jsx` as US1; implement after US1 to avoid conflicting edits.
- **US3**: Independent of US1/US2 except the final T022 check in `AuthContext.jsx`; run T022 after US1/US2.

### Within Each User Story

- Write the test first and confirm it fails.
- Implement the smallest change that makes the test pass.
- Run the story's test file before moving to the next story.
- Keep the public tour usable when the backend is unavailable.

### Parallel Opportunities

- Setup: T002, T003, T004, and T005 can run in parallel after T001.
- Foundation: T006 and T007 can run in parallel; T008 and T010 can run in parallel after their tests; T009 depends on T008.
- US1: T011 can run immediately; T012 depends on T011.
- US2: T013 and T014 can run in parallel; T015 depends on T013.
- US3: T016 through T021 can run in parallel with different files; T022 and T023 follow them.
- Polish: T024 and T025 can run in parallel; T026 through T029 can run in parallel; T031 and T032 can run in parallel after the build.

---

## Parallel Example: User Story 3

```text
Task: "Update apps/frontend/src/api/gallery.js to use buildApiUrl"
Task: "Update apps/frontend/src/api/client.js to use buildApiUrl and readJson"
Task: "Update apps/frontend/src/api/adminLocationsApi.js to use readJson"
Task: "Update apps/frontend/src/api/publicTranscripts.js to use readJson"
Task: "Update apps/frontend/src/api/floorStates.js to use readJson"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Setup (T001-T005).
2. Complete Foundational (T006-T010).
3. Complete US1 (T011-T012).
4. Run the US1 test file and confirm valid login, invalid login, and HTML-404 behavior.
5. Deploy the backend and set the Vercel origin (T024-T025) before calling the production MVP complete.

### Incremental Delivery

1. Setup + Foundational → shared API and startup configuration ready.
2. US1 → production login works; test and demo.
3. US2 → reload and logout work; test and demo.
4. US3 → gallery, transcripts, floor states, and analytics reach the backend and degrade gracefully.
5. Polish → full test suite, production smoke test, security checks, and documentation.

### Parallel Team Strategy

1. One developer completes Setup and Foundational.
2. After the foundation:
   - Developer A: US1, then US2 (shared `AuthContext.jsx`).
   - Developer B: US3 API clients and gallery feedback.
3. Merge after the shared `AuthContext.jsx` work is complete.
4. One maintainer performs the Render and Vercel deployment, then runs the quickstart.

---

## Notes

- Tests are mandatory for this feature because the bug is a production deployment regression.
- Keep `apps/backend/index.js` as the single backend entry point.
- Do not add runtime dependencies.
- Do not commit `.env` files, secrets, or real connection strings.
- Commit after each logical task group.
- Stop at each checkpoint to validate the story independently.
- The production smoke test requires both the Render service and the Vercel environment to be configured.
