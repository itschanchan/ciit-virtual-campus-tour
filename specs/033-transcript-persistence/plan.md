# Implementation Plan: Transcript Persistence Across Floors

**Branch**: `033-transcript-persistence` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/033-transcript-persistence/spec.md`

**Note**: This plan is filled in by `/speckit.plan` and drives `/speckit.tasks` and implementation.

## Summary

Make the narration transcript keep its open/closed state when a visitor switches floors, and remember each floor's transcript scroll (reading) position so returning to a floor restores where the visitor left off. The state persists across page reloads.

Approach: a small, dependency-free persistence helper backed by `localStorage` stores one shared "transcript open" flag plus a per-floor scroll position. `FloatingMenu` initializes from and writes to that helper, restores the current floor's scroll position when the panel is open, and degrades gracefully when storage is unavailable or corrupt.

## Technical Context

**Language/Version**: JavaScript (ES Modules); React 19.2, Vite 8.3

**Primary Dependencies**: React 19, React DOM 19, `@mui/icons-material` (icons), Tailwind CSS 4 (styling). No new dependencies.

**Storage**: Browser `localStorage` (client-side, durable per browser). Non-sensitive UI state only (transcript open flag + per-floor scroll offsets).

**Testing**: Vitest 5.1 + `@testing-library/react` 16 + `jsdom` 29 (existing frontend setup).

**Target Platform**: Modern web browsers across desktop, tablet, and mobile.

**Project Type**: Web application (React SPA frontend at `apps/frontend`).

**Performance Goals**: Persistence reads/writes are O(1) and tiny; no measurable impact on narration playback or rendering. Scroll restoration must not cause visible layout jank (target: single frame after panel render).

**Constraints**: No new dependencies; must not break narration audio or the existing floating-menu layout; storage failures must degrade gracefully; must remain keyboard-accessible and work under reduced-motion preferences.

**Scale/Scope**: ~14 floors; one transcript panel; per-floor scroll map of at most ~14 numeric entries.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|-----------|-------|--------|
| I. MERN Stack Alignment | React + Vite + ES Modules + Vitest; no alternative stack; no new deps | PASS |
| II. MVC Separation & Boundaries | Frontend-only change in `apps/frontend/src/lib` + `components`; no backend or DB access | PASS |
| III. Test-First Quality Gate | Plan adds unit tests for the storage helper and component regression tests; tests written before/with implementation | PASS |
| IV. Security, Secrets & Config | Only non-sensitive UI state in `localStorage`; no secrets, credentials, or tokens stored | PASS |
| V. Responsive, Accessible Experience | No layout redesign; transcript remains keyboard operable; behavior consistent across breakpoints and reduced motion | PASS |

No violations. Complexity Tracking left empty.

**Post-Phase 1 re-check: PASS** — the design artifacts (research, data model, storage contract, quickstart) introduce no new dependencies, no backend or database access, and no secrets. Test-first coverage is planned for both the storage helper and the component behavior.

## Project Structure

### Documentation (this feature)

```text
specs/033-transcript-persistence/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output (/speckit.plan command)
├── data-model.md        # Phase 1 output (/speckit.plan command)
├── quickstart.md        # Phase 1 output (/speckit.plan command)
├── contracts/           # Phase 1 output (/speckit.plan command)
│   └── transcript-storage.md
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```text
apps/frontend/
├── src/
│   ├── components/
│   │   └── FloatingMenu.jsx          # transcript toggle + panel (modified)
│   ├── lib/
│   │   └── transcriptStorage.js      # persistence helper (new/refactored)
│   └── tests/
│       ├── FloatingMenu.test.jsx     # component behavior tests (modified)
│       └── transcriptStorage.test.js # storage unit tests (new)
```

**Structure Decision**: Web application layout. This is a frontend-only change under `apps/frontend`, following the existing `lib/` (pure helpers) + `components/` + `tests/` convention used by `narrationStorage.js` and `sidebarStorage.js`. No backend changes.

## Complexity Tracking

> No constitution violations. This section is intentionally empty.
