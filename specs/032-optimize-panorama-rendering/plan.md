# Implementation Plan: Optimize Panorama Rendering

**Branch**: `032-optimize-panorama-rendering` | **Date**: 2026-11-28 | **Spec**: `specs/032-optimize-panorama-rendering/spec.md`

**Input**: Feature specification from `/specs/032-optimize-panorama-rendering/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

The virtual campus tour's Marzipano-based panorama viewer suffers from slow first-preview rendering, color flashes/visual artifacts during loading and scene transitions, and inconsistent caching behavior. Root causes include: duplicate viewer initialization on React re-renders, missing/inconsistent preview images, no format fallback (JPEG-only), default tile concurrency unmeasured, and cache headers misaligned with the new content-hashed URL strategy. The fix establishes a single stable viewer lifecycle, implements format-agnostic tile loading (AVIF→WebP→JPEG), tunes concurrency based on benchmarks, configures immutable caching for content-hashed URLs, and adds diagnostics to make loading failures visible.

## Technical Context

**Language/Version**: JavaScript (ES Modules), React 18+, Node.js LTS

**Primary Dependencies**: React, Marzipano (version from package.json), Vite, Tailwind CSS, Vitest, Supertest

**Storage**: Browser HTTP cache (Cache-Control headers); no localStorage/IndexedDB for this feature

**Testing**: Vitest + Supertest (backend); frontend tests with jsdom/@testing-library/react (deferred per AGENTS.md)

**Target Platform**: Modern web browsers on desktop, tablet, and mobile viewports

**Project Type**: Web application (MERN stack — frontend + backend)

**Performance Goals**: 
- First valid preview ≤2s (cold cache, median)
- Stable render ≤5s (cold cache)
- Warm-cache repeat visit ≥50% faster
- Scene transition ≤1.5s (warm cache)
- Panning/zooming during load: ≥55fps desktop, ≥30fps mobile

**Constraints**: 
- No Marzipano replacement; no new state-management library
- No CDN/infrastructure changes without evidence
- No hiding defects with overlays/delays
- Keep KISA style: max 3 indent levels, small helpers, no clever one-liners
- Preserve existing hotspots, navigation, scene data, API contracts
- No localStorage/IndexedDB persistence (online-only)

**Scale/Scope**: 
- Frontend: Marzipano viewer component, scene management, tile source factory, React integration
- Backend: Express static middleware cache headers
- Asset pipeline: Tile generation script/service updates for multi-format output and content-hashed paths

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Constitution Principle | Assessment | Status |
|---|---|---|
| I. MERN Stack Alignment | Uses existing React + Express + MongoDB stack; optimizes within Marzipano; no new framework/package. | PASS |
| II. MVC Separation | Frontend viewer logic separate from backend asset serving; no cross-layer mixing. | PASS |
| III. Test-First Quality Gate | Research phase identifies root causes; implementation adds diagnostics and regression tests for each fix. | PASS |
| IV. Security, Secrets, Configuration | No secrets; cache headers are public config; URL hashing uses source content only. | PASS |
| V. Responsive, Accessible Experience | All fixes verified at desktop/tablet/mobile; reduced-motion respected; no layout breaks. | PASS |

**Gate result**: All constitution principles pass. No violations require justification. Proceed to Phase 0.

**Post-design re-check (after Phase 1)**: All constitution principles still PASS. The design in `research.md`, `data-model.md`, `contracts/tile-source.md`, `contracts/viewer-lifecycle.md`, `contracts/cache-policy.md`, and `quickstart.md` stays within the React/Express frontend/backend, adds no new dependencies (uses existing Marzipano, React, Express, Vitest), requires failing regression tests first (Principle III), introduces no secrets (Principle IV), and preserves the accessible, responsive panorama experience across all viewports (Principle V). The content-hashed URL strategy and format factory are internal implementation details that do not affect external APIs.

## Project Structure

### Documentation (this feature)

```text
specs/032-optimize-panorama-rendering/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/
│   ├── tile-source.md       # Tile source factory contract
│   ├── viewer-lifecycle.md  # Viewer/scene lifecycle contract
│   └── cache-policy.md      # Cache-Control header contract
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

The repository follows the fixed layout `root/apps/backend` and `root/apps/frontend` per constitution Principle II.

```text
apps/frontend/
├── src/
│   ├── components/
│   │   ├── PanoramaViewer.jsx       # PRIMARY FIX TARGET: viewer lifecycle, scene switching
│   │   ├── PanoramaScene.jsx        # Scene creation, geometry, source config
│   │   └── ...other components
│   ├── lib/
│   │   ├── tileSourceFactory.js     # NEW: format-agnostic ImageUrlSource factory
│   │   ├── catalog.json             # Scene metadata (tile URLs, preview, geometry)
│   │   └── ...other libs
│   ├── hooks/
│   │   └── usePanoramaViewer.js     # Viewer lifecycle hook (if extracted)
│   └── tests/
│       └── PanoramaViewer.test.jsx  # NEW: lifecycle, format, cache tests
├── public/
│   └── panoramas/                   # Tile assets served statically
│       └── {sourceHash}/
│           ├── tile_{z}_{y}_{x}.jpg
│           ├── preview.jpg
│           └── metadata.json
├── package.json
├── vite.config.js
└── vitest.config.js

apps/backend/
├── index.js                         # Express app; static middleware for /panoramas
├── package.json
└── ...
```

**Structure Decision**: Web application structure per constitution Principle II. The feature touches:
- Frontend: `PanoramaViewer.jsx`, `PanoramaScene.jsx` (or equivalent), new `tileSourceFactory.js`, new tests
- Backend: `index.js` (static middleware cache headers for `/panoramas`)
- Asset pipeline: External generation script/service (documented in research, not in repo)

## Phase 0: Outline & Research

Research resolves all unknowns from Technical Context and spec clarifications. Output: `research.md`.

### Research Questions

1. **Viewer Lifecycle**: Where is `Marzipano.Viewer` created? Is it recreated on route/scene change? What is the cleanup path?
2. **Scene Management**: How are scenes created, stored, switched, and destroyed? Is there a scene cache?
3. **Preview Assets**: Do all scenes have valid `cubeMapPreviewUrl` or equirectangular preview? Are previews stale/mismatched?
4. **Tile Source Configuration**: How is `ImageUrlSource.fromString()` called? What is the URL template? Current `concurrency` value?
5. **Color Artifact Root Cause**: Compare preview vs. tile color/brightness/orientation. Check cube-face ordering, JPEG color profiles, CSS overlays.
6. **Asset Pipeline**: How are source panoramas converted to Marzipano tiles? What tool/script? Can it output AVIF/WebP and write to content-hashed paths?
7. **Cache Headers**: What `Cache-Control` headers does Express currently send for `/panoramas`? Supports `immutable`?
8. **Network Behavior**: Current tile request waterfall, protocol (HTTP/1.1 vs HTTP/2), cache hit/miss rates.
9. **React Integration**: Viewer container stability, resize handling, `viewChange` listener throttling, overlay profiling.
10. **Format Support**: Browser AVIF/WebP support detection strategy; URL template placeholder design.

## Phase 1: Design & Contracts

Phase 1 produces `data-model.md`, `contracts/tile-source.md`, `contracts/viewer-lifecycle.md`, `contracts/cache-policy.md`, and `quickstart.md`.

### Data Model Scope

- **Panorama Scene**: Geometry, tile levels, preview URL, source hash, format availability
- **Tile Source**: URL template, format priority, concurrency, cache policy
- **Viewer State**: Single instance, current scene, scene cache (bounded), lifecycle phase
- **Cache Policy**: URL pattern → Cache-Control header mapping

### Contracts

- **tile-source.md**: Factory function signature, format detection, URL template, concurrency config
- **viewer-lifecycle.md**: Viewer creation, scene switching, cleanup, `viewChange` handling
- **cache-policy.md**: Header rules for content-hashed URLs, mutable fallback, verification commands

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

No violations. Section not applicable.