# Feature Specification: Fix Vercel Admin Login

**Feature Branch**: `035-fix-vercel-admin-login`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "CIIT admin cannot log in on the Vercel deployment. The browser shows `Unexpected token 'T', \"The page c\"... is not valid JSON` and `POST https://ciit-virtual-campus-tour.vercel.app/api/admin/login 404 (Not Found)`. The admin credentials are connected to the database configured through Vercel's storage integration."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin signs in on the deployed site (Priority: P1)

An administrator opens the production admin login page, enters valid credentials, and reaches the admin dashboard. If the credentials are wrong, the page shows a clear message instead of a browser console error.

**Why this priority**: Admin login is the entry point for all administrative work. While it is broken, no administrator can manage locations, transcripts, galleries, or settings in production.

**Independent Test**: On the production URL in a clean browser session, submit valid credentials and confirm the dashboard loads. Then submit invalid credentials and confirm a readable error appears with no unhandled JSON parse error.

**Acceptance Scenarios**:

1. **Given** the deployed site and backend service are reachable and the admin account exists, **When** an administrator submits valid credentials, **Then** the administrator is authenticated and taken to the admin dashboard.
2. **Given** the deployed site is reachable, **When** an administrator submits invalid credentials, **Then** access is denied with a readable message and the page does not crash.
3. **Given** the login request receives an unavailable or non-JSON response, **When** the administrator submits credentials, **Then** the page shows a clear service-unavailable message instead of a JSON parse error.

---

### User Story 2 - Admin session survives reload and logout works (Priority: P2)

An authenticated administrator reloads the admin page and remains signed in. When the administrator signs out, the session is cleared and protected pages are no longer accessible.

**Why this priority**: A login that disappears on the next page load is not usable for real admin work. Logout must also reliably end the session so shared devices do not retain access.

**Independent Test**: Sign in on the production URL, reload the browser, and confirm the dashboard still loads. Sign out, confirm the login page appears, and confirm a protected admin URL no longer shows admin content.

**Acceptance Scenarios**:

1. **Given** an administrator signed in successfully, **When** the page is reloaded before the session expires, **Then** the administrator remains authenticated.
2. **Given** an administrator is signed in, **When** the administrator signs out, **Then** the session is cleared and protected admin pages are inaccessible.
3. **Given** there is no active session or the session has expired, **When** an administrator opens a protected admin page, **Then** the login page is shown.

---

### User Story 3 - All backend-dependent features use the deployed backend (Priority: P3)

A visitor or administrator uses a feature that depends on the backend, such as the gallery, transcripts, or analytics, and the request reaches the deployed backend instead of returning a 404 from the static site host. When the backend is unavailable, the interface degrades gracefully.

**Why this priority**: The same misrouting that breaks login also breaks every other backend call. Fixing only the login screen would leave the deployed application partially broken and hide the underlying configuration problem.

**Independent Test**: On the production URL, open the gallery and transcript surfaces and confirm their requests reach the configured backend origin. Disable the backend and confirm the tour stays usable with a clear, non-blocking unavailable state.

**Acceptance Scenarios**:

1. **Given** the production frontend is configured with a backend origin, **When** any backend-dependent feature makes a request, **Then** the request targets that backend origin and does not return a 404 from the static host.
2. **Given** the backend returns an error or is unreachable, **When** a visitor opens the gallery or transcript surface, **Then** the tour remains usable and the failure is shown as a clear unavailable state.
3. **Given** an administrator uses an admin surface that calls the backend, **When** the backend is reachable, **Then** the request succeeds through the same configured origin used by login.

### Edge Cases

- The production build is created without a backend address: the deployment must fail visibly or show a clear configuration error instead of silently sending requests to the static host.
- The configured backend address has a trailing slash, whitespace, or a different scheme: requests must still resolve correctly, and an insecure address must not be used from a secure page.
- A preview deployment uses a different hostname than production: only explicitly allowed frontend origins may call the backend with credentials.
- Browser privacy settings block cross-site session storage: login may succeed while session restore fails; the administrator must see a clear message and be able to sign in again.
- The backend is cold-starting or slow: the interface must show a pending state and then a readable timeout message, not a JSON parse error.
- The backend connects to a different database than the one containing the admin account: login must report invalid credentials rather than exposing database details.
- The backend is reachable but missing a required token-signing setting: startup must fail before accepting traffic instead of returning a misleading login error.
- An older cached frontend bundle still points at the static host: the user must be able to recover by reloading after the deployment completes.
- Multiple frontend deployments exist: each allowed deployment must be configured deliberately, and unlisted origins must be rejected.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The deployed frontend MUST send every backend request to a configured backend origin rather than to the static site host.
- **FR-002**: The production environment MUST expose the backend service and its admin authentication endpoints at a reachable address.
- **FR-003**: The deployed backend MUST connect to the database that contains the administrator accounts used for login.
- **FR-004**: Authentication requests MUST carry session credentials and MUST be accepted only from explicitly allowed frontend origins.
- **FR-005**: A successful login MUST establish a session that survives a page reload until the session expires.
- **FR-006**: Signing out MUST clear the active session and make protected admin pages inaccessible.
- **FR-007**: When a backend request returns a non-JSON response, an HTTP error, or no response, the interface MUST show a clear user-facing message and MUST NOT raise an unhandled JSON parse error.
- **FR-008**: Every backend-dependent frontend feature MUST use the same configured backend origin; no feature may keep a hardcoded site-relative backend path.
- **FR-009**: A production build or deployment that lacks a backend origin MUST fail visibly or present a clear configuration error rather than serving a broken login page.
- **FR-010**: The backend service MUST be deployed as a separately hosted, always-running service, and the deployed frontend MUST be configured with that service's public address.
- **FR-011**: This change MUST cover every backend-dependent feature, including admin authentication, gallery, transcripts, and analytics, so all deployed requests use the configured backend address.
- **FR-012**: The deployed backend MUST receive its database connection through the existing `MONGODB_URI` setting, set on the backend host to the same database used by the administrator accounts.
- **FR-013**: Deployment documentation MUST list every required configuration name, where it is set, and which application consumes it, without recording secret values.
- **FR-014**: Secrets, database credentials, and signing keys MUST NOT appear in the client bundle, logs, or repository.
- **FR-015**: The fix MUST NOT introduce new runtime dependencies.
- **FR-016**: The backend MUST fail fast at startup when a required database connection or token-signing setting is missing, and the failure message MUST NOT reveal secret values.

### Key Entities *(include if feature involves data)*

- **Admin account**: An administrator identity with a username, password hash, email, and role. It must exist in the database used by the deployed backend.
- **Admin session**: The authenticated state established at login, represented by a short-lived access credential and a longer-lived refresh credential held by the browser. It determines whether protected admin pages are accessible.
- **Deployment configuration**: The non-secret and secret settings that connect the frontend, backend, and database: backend origin, database connection, signing secrets, and allowed frontend origins. Secret values live only in the hosting environments.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: An administrator with valid credentials reaches the admin dashboard on the first attempt within 10 seconds on the production site.
- **SC-002**: A production login, reload, and logout sequence produces zero JSON parse errors in the browser console.
- **SC-003**: 100% of backend requests made during a production admin session reach the configured backend service, with zero requests mistakenly served by the static site host.
- **SC-004**: An authenticated administrator remains signed in after a page reload for at least the configured refresh-session lifetime.
- **SC-005**: Invalid credentials produce a readable message within 5 seconds and never crash the page.
- **SC-006**: Zero secrets, database credentials, or signing keys appear in built client assets or committed files.
- **SC-007**: The public tour remains usable when the backend is unavailable, and gallery and transcript surfaces show a non-blocking unavailable state.

## Assumptions

- An administrator account already exists in the target database; this change does not create or seed accounts.
- The backend runs as a separate, always-running service (e.g., Render, Railway, Fly.io), matching the existing server startup and session design; the frontend remains statically hosted on Vercel. Serverless function hosting (Vercel Functions, AWS Lambda, etc.) is explicitly out of scope for the backend.
- The production frontend and backend are served over HTTPS.
- Configuration changes require a new deployment because the frontend reads its backend origin at build time.
- The database provider accepts connections from the deployed backend host.
- The backend host is configured with the database connection, all token-signing secrets, production mode, and the allowed frontend origins before it accepts traffic.
- Vercel's `STORAGE_MONGO_URI` is treated as the source of the same database connection string, which is copied to the backend host as `MONGODB_URI`.
- The target browsers support the configured cross-site session behavior; users with privacy settings that block it receive a clear message.
- The Vercel project may be rooted at the repository root or at `apps/frontend`; verification covers the actual project settings.
- No database schema changes and no new runtime dependencies are required.
- The existing admin authentication behavior, roles, and session lifetime remain unchanged.

## Clarifications

### Session 2026-12-04

- Q: Should the backend use Vercel serverless functions with @vercel/functions MongoDB pooling, or an always-running server? → A: Always-running server (Render or similar) with Express; serverless backend is out of scope.
- Q: Confirm hosting choice for backend? → A: Keep always-running Render backend; deployment is manual via Render dashboard (no render.yaml Blueprint).
