# Implementation Plan: Fix Vercel Admin Login

**Branch**: `035-fix-vercel-admin-login` | **Date**: 2026-12-04 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/035-fix-vercel-admin-login/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

The production admin login fails because the Vercel-hosted frontend falls back to relative `/api` paths while Vercel serves only the static build. The HTML 404 page then breaks `response.json()`.

**Technical Approach**:
- Deploy the existing Express backend as a separate, always-running Render web service.
- Configure the Vercel frontend build with `VITE_API_BASE_URL`, pointing at the backend service.
- Route every frontend API client through `buildApiUrl`, including the gallery and analytics clients that currently bypass it.
- Add safe response parsing so HTML/error responses become clear user messages instead of JSON parse errors.
- Fail the Vercel build when the API origin is missing or invalid, and fail backend startup when a required database or token-signing setting is missing.
- Document the deployment configuration and add regression tests for the reported failure.

## Technical Context

**Language/Version**: JavaScript ES Modules; Node.js 24.x (minimum 22.12); React 19 with Vite 8.

**Primary Dependencies**: Existing backend dependencies only: express, mongoose, jsonwebtoken, cookie-parser, cors, dotenv, bcrypt. Existing frontend dependencies only: react, react-dom, vite. No new runtime dependencies.

**Storage**: MongoDB Atlas through `MONGODB_URI`. No schema or data migration changes.

**Testing**: Vitest for backend services, startup, and HTTP behavior with Supertest; Vitest and Testing Library for frontend API helpers, context, and login page behavior.

**Target Platform**: Static frontend on Vercel; always-running Linux Node web service on Render; both served over HTTPS on separate origins.

**Project Type**: MERN web application with a separate frontend and backend.

**Performance Goals**:
- A valid admin login reaches the dashboard within 10 seconds (SC-001).
- An invalid login or backend failure shows a message within 5 seconds (SC-005).
- The backend stays warm so the first login does not wait for a cold start.
- The public tour remains usable when the backend is unavailable (SC-007).

**Constraints**:
- `VITE_API_BASE_URL` is read at build time, so changing it requires a Vercel redeploy.
- The frontend and backend remain on separate origins; CORS must allow only explicit origins with credentials.
- Production cookies require HTTPS and `SameSite=None; Secure`.
- Secrets remain in the hosting environments and never enter the repository or client bundle.
- The backend keeps `apps/backend/index.js` as the single entry point.
- Code follows the project KISA rules: shallow destructuring, early returns, no deep nesting, no new dependencies.
- The fix must not change existing authentication behavior, roles, or session lifetime.

**Scale/Scope**:
- One production frontend and optional preview deployments.
- One backend service.
- Six frontend API areas: admin auth, admin locations/settings, gallery, public transcripts, floor states, and analytics.
- No new database collections or fields.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MERN Stack Alignment | PASS | Uses the existing Express, MongoDB, React, Vite, and Vitest stack. No new runtime dependencies. |
| II. MVC Separation | PASS | Backend keeps HTTP, service, and model responsibilities. Frontend keeps API calls in `src/api` and `src/lib`; no direct database access. |
| III. Test-First Quality Gate | PASS | Adds backend startup tests and frontend regression tests for non-JSON responses and API URL building. |
| IV. Security, Secrets, and Configuration Discipline | PASS | Environment variables stay in hosting environments; CORS remains an explicit allowlist; startup validates required settings; secrets are never logged. |
| V. Responsive, Accessible Immersive Experience | PASS | No layout changes. Login failures become readable messages, and the public tour remains usable when the backend is down. |

**Gate Result**: PASS. No violations or complexity exceptions are required.

## Project Structure

### Documentation (this feature)

```text
specs/035-fix-vercel-admin-login/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   ├── admin-auth-api.md
│   └── deployment-config.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
apps/
├── backend/
│   ├── index.js                       # Startup validation and CORS allowlist
│   ├── controllers/AuthController.js  # Existing login/session/logout responses
│   ├── services/AuthService.js        # Existing token signing
│   ├── tests/startup.test.js          # Missing-config regression tests
│   └── .env.example                   # Documented required settings
│
└── frontend/
    ├── vite.config.js                 # Vercel build-time API origin guard
    ├── .env.example                   # Production API origin example
    ├── src/
    │   ├── lib/api.js                 # API origin normalization and safe JSON reader
    │   ├── context/AuthContext.jsx    # Login/session error handling
    │   ├── api/gallery.js             # Use shared API origin
    │   ├── api/client.js              # Use shared API origin and safe parsing
    │   ├── api/adminLocationsApi.js   # Use shared safe parsing
    │   ├── api/publicTranscripts.js   # Use shared safe parsing
    │   ├── api/floorStates.js         # Use shared safe parsing
    │   └── tests/
    │       ├── api.test.js            # URL and non-JSON response tests
    │       └── AdminLoginPage.test.jsx
    │
docs/
└── deployment.md                      # Required settings and deployment steps

render.yaml                            # Render Blueprint for the backend service
README.md                              # Link to deployment documentation
```

**Structure Decision**: The existing web-application split stays in place. Deployment configuration is added at the repository root, backend startup and tests stay under `apps/backend`, and frontend API behavior stays under `apps/frontend`. No new application layer or package is introduced.

## Phase 0: Research Summary

Research decisions are recorded in [research.md](./research.md). Key outcomes:

- Host the backend on Render as an always-running web service using a `render.yaml` Blueprint.
- Use `VITE_API_BASE_URL` as the single frontend API origin and fail the Vercel build when it is missing or not HTTPS.
- Keep the existing cross-origin cookie and CORS design; add preview origins through `CORS_ORIGINS`.
- Require `MONGODB_URI`, `MONGODB_NAME`, `JWT_SECRET`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET` at backend startup.
- Parse responses defensively and map failures to clear messages.
- Route gallery, transcripts, floor states, analytics, and admin calls through the shared API helper.

## Phase 1: Design Summary

- [data-model.md](./data-model.md): no new persisted entities; documents the existing admin account, session, and deployment configuration.
- [contracts/admin-auth-api.md](./contracts/admin-auth-api.md): login, session, refresh, and logout behavior, cookies, CORS, and error responses.
- [contracts/deployment-config.md](./contracts/deployment-config.md): every required environment setting, its consumer, and its host.
- [quickstart.md](./quickstart.md): local and production validation scenarios for the reported failure and the fixed behavior.

## Post-Design Constitution Re-check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MERN Stack Alignment | PASS | Design uses the existing stack and no new runtime dependencies. |
| II. MVC Separation | PASS | Deployment files and frontend API helpers do not blur backend/frontend boundaries. |
| III. Test-First Quality Gate | PASS | Each behavior change has a regression test in the design. |
| IV. Security, Secrets, and Configuration Discipline | PASS | Startup validation, explicit CORS origins, and environment-only secrets are part of the design. |
| V. Responsive, Accessible Immersive Experience | PASS | Error states are readable and the public tour degrades gracefully. |

**Gate Result**: PASS.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | All principles are satisfied with existing patterns. |
