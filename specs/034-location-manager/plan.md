# Implementation Plan: Location Manager Admin Tool

**Branch**: `034-location-manager` | **Date**: 2026-12-01 | **Spec**: specs/034-location-manager/spec.md

**Input**: Feature specification from `/specs/034-location-manager/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

The Location Manager Admin Tool provides a dashboard for administrators to manage the 13 fixed tour floors (Lower ground through Eleventh Floor), edit floor names and narration transcripts, view backend health status, and manage their own account credentials. The tool integrates with the existing admin dashboard, uses the existing transcript file structure (`/public/transcripts/CIIT_Glitch_Virtual_Campus_Transcript_{1-10}.md`), and leverages the existing authentication system (spec 022).

**Technical Approach**: 
- Backend: New Express.js routes under `/api/admin/locations` for floor CRUD (read/update only), backend status, and admin settings (username/email/password). MongoDB storage for floor customizations and admin credentials.
- Frontend: New admin page/component at `/admin/locations` with floor list, per-floor edit forms with explicit Save/Reset buttons, backend status indicators, and settings form with current password verification.

## Technical Context

**Language/Version**: JavaScript (ES Modules), Node.js LTS (via nvm)

**Primary Dependencies**: 
- Backend: express, mongoose, jsonwebtoken, cookie-parser, cors, dotenv, supertest, vitest
- Frontend: react, react-dom, vite, eslint, vitest

**Storage**: MongoDB (Mongoose) for floor customizations (name, transcript override) and admin account settings. File system (`/public/transcripts/`) for default transcript content.

**Testing**: Vitest for both backend (API routes, services) and frontend (components). Supertest for backend HTTP testing.

**Target Platform**: Web application (desktop and mobile responsive per Constitution Principle V)

**Project Type**: Web application (MERN stack - MongoDB, Express, React, Node.js)

**Performance Goals**: 
- Backend status indicators display within 5 seconds (SC-005)
- Page load and data fetch under 2 seconds on typical connection
- Support concurrent admin users (last-save-wins for floor edits)

**Constraints**: 
- MERN stack only (Constitution Principle I)
- Strict backend/frontend separation (Constitution Principle II)
- Test-first development (Constitution Principle III)
- No secrets in version control (Constitution Principle IV)
- Responsive design for desktop and mobile (Constitution Principle V)
- No new runtime dependencies without maintainer approval
- Backend entry point remains `apps/backend/index.js` (single module-scope Express app)

**Scale/Scope**: 
- 13 fixed floors with name + transcript fields
- 1 admin account settings section
- 3 backend status indicators
- Single admin dashboard page

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MERN Stack Alignment | PASS | Uses existing MERN stack; no new runtime dependencies needed |
| II. MVC Separation | PASS | Backend owns API/data; frontend owns UI; no direct DB access from frontend |
| III. Test-First Quality Gate | PASS | Plan includes test generation for all new endpoints and components |
| IV. Security/Secrets | PASS | JWT auth exists; password hashing; env vars for config; current password verification for sensitive changes |
| V. Responsive/Accessible | PASS | Admin page will use existing responsive patterns; keyboard operable forms |

**Gate Result**: PASS - No violations. Proceed to Phase 0.

## Project Structure

### Documentation (this feature)

```text
specs/034-location-manager/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
│   ├── admin-locations-api.md
│   └── admin-settings-api.md
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
# Web application (MERN stack)
apps/
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── adminLocationsController.js
│   │   │   └── adminSettingsController.js
│   │   ├── models/
│   │   │   ├── FloorCustomization.js
│   │   │   └── AdminAccount.js
│   │   ├── routes/
│   │   │   └── adminLocations.js
│   │   ├── services/
│   │   │   ├── floorService.js
│   │   │   ├── transcriptService.js
│   │   │   └── adminSettingsService.js
│   │   ├── utils/
│   │   │   └── transcriptLoader.js
│   │   └── tests/
│   │       ├── adminLocations.test.js
│   │       ├── adminSettings.test.js
│   │       └── transcriptService.test.js
│   └── index.js          # Single entry point (existing)
│
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   └── AdminLocations.jsx
    │   ├── components/
    │   │   ├── admin/
    │   │   │   ├── FloorEditor.jsx
    │   │   │   ├── BackendStatus.jsx
    │   │   │   └── AdminSettings.jsx
    │   │   └── ui/ (existing reusable components)
    │   ├── context/
    │   │   └── AdminLocationsContext.jsx
    │   ├── api/
    │   │   └── adminLocationsApi.js
    │   ├── lib/
    │   │   └── floorConstants.js
    │   └── tests/
    │       ├── AdminLocations.test.jsx
    │       ├── FloorEditor.test.jsx
    │       ├── BackendStatus.test.jsx
    │       └── AdminSettings.test.jsx
    └── public/
        └── transcripts/  # Existing transcript files
```

**Structure Decision**: Option 2 (Web application). The feature adds backend routes/controllers/services/models under `apps/backend/src/` and frontend pages/components under `apps/frontend/src/`, following the existing MVC separation and directory conventions.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | All principles satisfied with existing patterns |
