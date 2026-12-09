# Implementation Plan: Fix Asset Rendering Errors

**Branch**: `037-fix-asset-rendering` | **Date**: 2026-12-09 | **Spec**: specs/037-fix-asset-rendering/spec.md

**Input**: Feature specification from `/specs/037-fix-asset-rendering/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

Fix asset rendering errors on Vercel deployments: panoramic images returning 404 for tiles/preview images, narration audio failing to play with "could not be played" error, console pollution from [DIAG] logs, onMouseWheel warnings, CSP violations, and cookie partitioning warnings. The fix involves aligning tile source configuration with deployed asset paths, ensuring audio elements work with Vercel's static serving, removing production diagnostic logs, updating vendor Marzipano to fix onMouseWheel, and verifying CSP compliance.

## Technical Context

**Language/Version**: JavaScript (ES Modules), Node.js LTS (via nvm)

**Primary Dependencies**: React 18 + Vite (frontend), Express.js (backend), Marzipano (panorama viewer), MUI (UI components), Vitest (testing)

**Storage**: Static assets on Vercel (tiles/, voice/, transcripts/, panoramas/), MongoDB + Mongoose (backend data)

**Testing**: Vitest + Supertest (backend), Vitest + React Testing Library + jsdom (frontend - deferred per AGENTS.md)

**Target Platform**: Web (desktop, tablet, mobile) - deployed to Vercel

**Project Type**: Web application (MERN stack - frontend only for this feature)

**Performance Goals**: Panorama initial load <5s, narration start <2s, transcript load <1s on typical broadband

**Constraints**: No new runtime dependencies without maintainer approval; must follow KISA syntax rules (max 3 indent levels, no clever one-liners, max 25-30 line functions); mobile-first responsive design with Tailwind CSS; CSS-first responsiveness (no React hooks for viewport detection)

**Scale/Scope**: 10+ floor locations, 10 narration entries, ~50 panorama scenes, tile pyramids per scene

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MERN Stack Alignment | ✅ PASS | Fix uses existing stack (React/Vite, Marzipano, no new deps) |
| II. MVC Separation | ✅ PASS | Frontend-only changes; no backend modifications |
| III. Test-First Quality Gate | ✅ PASS | Will add regression tests for asset loading |
| IV. Security, Secrets, Config | ✅ PASS | No secrets involved; static asset paths only |
| V. Responsive, Accessible Experience | ✅ PASS | Fixes ensure panoramas/narration work on all devices |

**Gate Result**: ✅ ALL CHECKS PASS - Proceed to Phase 0

## Project Structure

### Documentation (this feature)

```text
specs/037-fix-asset-rendering/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/           # Phase 1 output
└── tasks.md             # Phase 2 output (later)
```

### Source Code (repository root)

```text
# Web application (frontend + backend detected)
apps/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   ├── tests/
│   │   └── utils/
│   └── tests/
│
└── frontend/
    ├── public/
    │   ├── tiles/           # Panorama tile pyramids (JPEG)
    │   ├── voice/           # Narration MP3 files
    │   ├── transcripts/     # Narration Markdown files
    │   ├── panoramas/       # Preview/equirectangular images
    │   ├── vendor/          # Marzipano, bowser, screenfull
    │   └── img/             # UI icons
    ├── src/
    │   ├── components/      # React components (PanoramaViewer, Marzipano, FloatingMenu, NarrationTranscript, etc.)
    │   ├── pages/
    │   ├── hooks/           # usePanoramaViewer
    │   ├── lib/             # Utilities (tileSourceFactory, diagnostics, catalog, transcripts, narrationCatalog)
    │   ├── context/         # TourContext, AuthContext
    │   ├── api/             # API clients
    │   └── tests/
    └── tests/
```

**Structure Decision**: This is a frontend-only fix within the existing MERN stack web application. Changes will be confined to `apps/frontend/src/` (React components, hooks, lib utilities) and `apps/frontend/public/` (static asset verification). No backend changes required.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | All constitution checks pass |

## Phase Completion Status

### Phase 0: Research ✅ COMPLETE
- **Output**: `research.md`
- **Resolved Clarifications**:
  1. [DIAG] logs: Vite tree-shaking handles production removal; verify build output
  2. Scene ID mismatch: Update catalog.json tileUrlTemplate/previewUrl to `/tiles/{sceneId}/` format
  3. onMouseWheel: Patch vendor marzipano.js to use standard `wheel` event
  4. CSP violations: Third-party iframe issue; out of scope

### Phase 1: Design & Contracts ✅ COMPLETE
- **Output**: `data-model.md`
  - Entities: PanoramaScene, NarrationEntry, TileSourceConfig, DiagnosticEvent
  - Relationships and validation rules defined
  - Asset path conventions documented
- **Output**: `contracts/asset-path-contract.md`
  - Tile, preview, audio, transcript, vendor script paths
  - Deployed scene ID inventory
  - Verification checklist
- **Output**: `contracts/component-interfaces.md`
  - PanoramaViewer, usePanoramaViewer, createTileSource, FloatingMenu, NarrationTranscript, Diagnostics
  - Props, returns, behavior contracts
- **Output**: `quickstart.md`
  - Local dev, Vercel preview, production validation steps
  - Asset verification commands
  - Regression test scenarios
  - Sign-off criteria

## Post-Design Constitution Check

*Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MERN Stack Alignment | ✅ PASS | No new dependencies; uses existing React/Vite/Marzipano |
| II. MVC Separation | ✅ PASS | Frontend-only; no backend changes |
| III. Test-First Quality Gate | ✅ PASS | Quickstart includes regression test scenarios |
| IV. Security, Secrets, Config | ✅ PASS | No secrets; static asset paths only |
| V. Responsive, Accessible Experience | ✅ PASS | Fixes target all viewports; narration has transcript fallback |

**Gate Result**: ✅ ALL CHECKS PASS - Ready for Phase 2 (Tasks)

## Generated Artifacts Summary

| Artifact | Path | Purpose |
|----------|------|---------|
| Specification | specs/037-fix-asset-rendering/spec.md | Feature requirements and success criteria |
| Research | specs/037-fix-asset-rendering/research.md | Clarification resolutions and technical findings |
| Data Model | specs/037-fix-asset-rendering/data-model.md | Entity definitions, relationships, validation |
| Asset Path Contract | specs/037-fix-asset-rendering/contracts/asset-path-contract.md | Deployed asset paths and verification |
| Component Interfaces | specs/037-fix-asset-rendering/contracts/component-interfaces.md | Internal React component contracts |
| Quickstart | specs/037-fix-asset-rendering/quickstart.md | Validation guide for dev/preview/prod |
| Plan | specs/037-fix-asset-rendering/plan.md | This implementation plan |

## Next Steps (Phase 2: Tasks)

Run `/speckit.tasks` to generate `tasks.md` with implementation tasks:
1. Update catalog.json tileUrlTemplate/previewUrl for all locations
2. Patch vendor/marzipano.js (replace onMouseWheel with wheel)
3. Verify Vite production build strips diagnostic logs
4. Verify narrationCatalog.json audioSrc/transcriptSrc paths match deployed files
5. Add regression tests for asset loading
6. Deploy to Vercel preview and run quickstart validation
7. Deploy to production and run full validation
