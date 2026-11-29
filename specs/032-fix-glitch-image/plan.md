# Implementation Plan: Fix glitch.png Image 404 on Vercel

**Branch**: `032-fix-glitch-image` | **Date**: 2026-11-29 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/032-fix-glitch-image/spec.md`

**Note**: This plan is filled in by the `/speckit.plan` command from `.specify/templates/plan-template.md`.

## Summary

Fix the `glitch.png` image 404 on the Vercel deployment. The image is referenced in `src/index.css` as `url('glitch.png')` but the file is not where Vite resolves it from, so the built CSS requests `/assets/glitch.png` which returns 404 on Vercel. The fix places `glitch.png` under `public/assets/` (served at the site root by Vite/Vercel) and updates `src/index.css` to reference `/assets/glitch.png`, matching the reported 404 URL exactly. Frontend-only static-asset change; no backend changes and no new dependencies.

## Technical Context

**Language/Version**: JavaScript (ES Modules, ES2022); React 19 + Vite

**Primary Dependencies**: React, react-dom (existing); Vite (existing); no new packages

**Storage**: N/A — static image asset only; no database or persistent storage

**Testing**: Vitest for frontend; existing `apps/frontend` test suite and lint; validation via quickstart scenarios

**Target Platform**: Modern evergreen browsers on desktop, tablet, and mobile viewports

**Project Type**: Web application (`apps/frontend` + `apps/backend`); frontend-only static-asset fix plus `vercel.json` awareness

**Performance Goals**: `glitch.png` loads with HTTP 200 on every page load; zero 404 or broken-image errors

**Constraints**: Image must be served at `/assets/glitch.png` (matching the reported 404 URL); no backend route changes; frontend owns static assets per Constitution Principle II; KISA style (max indent 3, blocks 25–30 active lines)

**Scale/Scope**: One image asset (`glitch.png`, ~1.7 MB); one CSS file (`src/index.css`, 3 references); single Vercel static deployment

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Result | Evidence |
|:---|:---|:---|
| I. MERN Stack Alignment (NON-NEGOTIABLE) | PASS | React + Vite + JavaScript ES Modules + Vitest; no new dependencies and no backend framework changes |
| II. MVC Separation and Application Boundaries | PASS | Static asset placement and CSS reference live entirely in `apps/frontend` (`public/`, `src/`); backend untouched; frontend owns static assets |
| III. Test-First Quality Gate (NON-NEGOTIABLE) | PASS | No new source code added; validation via existing frontend lint/test suite plus quickstart scenarios; no new test failures introduced |
| IV. Security, Secrets, and Configuration Discipline | PASS | Public branding image; no secrets, credentials, or configuration changes |
| V. Responsive, Accessible Immersive Experience | PASS | Image already in existing usage; no layout or UX change; alt-text handling unchanged |

**Baseline note**: No pre-existing failures are affected. The plan must not introduce new frontend lint errors or test failures.

**Post-design re-check**: PASS. Phase 1 introduces no new principles, projects, dependencies, or backend surface. See `research.md` for resolved decisions.

## Project Structure

### Documentation (this feature)

```text
specs/032-fix-glitch-image/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Not applicable (no external interface; internal static asset)
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created here)
```

### Source Code (repository root)

```text
apps/frontend/
├── public/
│   └── assets/
│       └── glitch.png   # glitch.png served at /assets/glitch.png (new location)
├── src/
│   └── index.css        # url('glitch.png') -> url('/assets/glitch.png') (3 references)
vercel.json              # Unchanged (no routing change needed for public/ assets)
```

**Structure Decision**: Web application structure (`apps/frontend` + `apps/backend`). This feature touches only `apps/frontend/public/assets/glitch.png` (asset relocation) and `apps/frontend/src/index.css` (3 URL reference updates). `vercel.json` is unchanged because `public/` assets are served at the site root by Vite/Vercel by default. Documentation artifacts live under `specs/032-fix-glitch-image/`.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No constitution violations; this section is intentionally empty.
