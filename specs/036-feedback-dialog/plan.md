# Implementation Plan: Feedback Dialog with Embedded Survey

**Branch**: `036-feedback-dialog` | **Date**: 2026-12-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/036-feedback-dialog/spec.md`

**Note**: This template is filled in by the `/speckit.plan` command; its definition describes the execution workflow.

## Summary

Add a "Feedback" button to the floating menu that opens a responsive modal dialog containing an embedded Airtable survey form. The dialog must work across desktop, tablet, and mobile viewports, follow existing dialog patterns for focus management and accessibility, and integrate cleanly with the existing floating menu component.

**Technical Approach**:
- Add a Feedback button to `FloatingMenu.jsx` on the right side with background color #ece83a
- Create a new `FeedbackDialog.jsx` component following the existing dialog patterns (like `FloorDirectoryDialog` and `GalleryDialog`)
- The dialog will contain an iframe embedding the Airtable form at the provided URL
- Implement responsive styling using Tailwind CSS mobile-first approach
- Ensure proper focus management, keyboard accessibility, and ARIA attributes
- Handle mobile sidebar coverage behavior (dialog hidden when sidebar covers overlays)

## Technical Context

**Language/Version**: JavaScript ES Modules; React 19 with Vite 8; Tailwind CSS for styling.

**Primary Dependencies**: Existing frontend dependencies only: react, react-dom, @mui/icons-material. No new runtime dependencies.

**Testing**: No dedicated testing framework configured for frontend components. Manual verification via browser dev tools and responsive design mode.

**Target Platform**: Static frontend on Vercel; browser-based virtual tour application.

**Project Type**: React single-page application with virtual tour panoramas.

**Performance Goals**:
- Dialog opens within 300ms of button click
- Airtable iframe loads within 3 seconds on typical broadband
- No layout shift when dialog opens/closes

**Constraints**:
- Code follows the project KISA rules: shallow destructuring, early returns, no deep nesting (max indent 3), no monolithic blocks (>25-30 lines), no obscure language features
- Mobile-first responsive design using Tailwind CSS responsive prefixes (sm:, md:, lg:, xl:)
- No React hooks for viewport detection - use CSS media queries only
- Follow existing dialog patterns for z-index layering (z-60 for dialogs, z-25 for floating menu, z-30/z-50 for sidebar)
- Dialog must respect `hidePanel` behavior when mobile sidebar is open
- No new dependencies allowed without maintainer approval

**Scale/Scope**:
- One new component: `FeedbackDialog.jsx`
- One modified component: `FloatingMenu.jsx` (add button, import dialog)
- No backend changes required
- No new API endpoints

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MERN Stack Alignment | PASS | Uses existing React, Vite, Tailwind stack. No new runtime dependencies. |
| II. MVC Separation | PASS | Frontend-only feature. No database or backend changes. |
| III. Test-First Quality Gate | PASS | Manual validation scenarios defined in quickstart.md. No automated test framework for UI components. |
| IV. Security, Secrets, and Configuration Discipline | PASS | No secrets involved. Airtable URL is public embed. No environment variables needed. |
| V. Responsive, Accessible Immersive Experience | PASS | Dialog designed for all viewports with proper ARIA, focus management, keyboard navigation. |

**Gate Result**: PASS. No violations or complexity exceptions are required.

## Project Structure

### Documentation (this feature)

```text
specs/036-feedback-dialog/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── ui-contract.md   # Dialog interface contract
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 output (created by /speckit.tasks)
```

### Source Code (repository root)

```text
apps/frontend/
├── src/
│   ├── components/
│   │   ├── FloatingMenu.jsx        # Modified: add Feedback button, import FeedbackDialog
│   │   ├── FeedbackDialog.jsx      # New: dialog component with embedded iframe
│   │   ├── FloorDirectoryDialog.jsx # Reference for dialog patterns
│   │   └── GalleryDialog.jsx        # Reference for dialog patterns
│   └── lib/
│       └── viewport.js              # Reference for isNarrowViewport utility
```

**Structure Decision**: The new dialog component follows the existing pattern of `FloorDirectoryDialog` and `GalleryDialog` - always mounted, controlled via `open` prop, focus management with `returnFocusRef`, proper ARIA attributes, and z-index layering at z-60.

## Phase 0: Research Summary

Research decisions are recorded in [research.md](./research.md). Key outcomes:

- Use MUI `FeedbackIcon` (or `ChatIcon`) for the button icon to match existing icon-only button pattern
- Dialog header with title "Feedback" and close button for accessibility
- Follow `FloorDirectoryDialog` pattern for focus management, animations, and z-index (z-60)
- Mobile sidebar coverage: dialog hidden when `sidebarOpen && isNarrowViewport()` (same as GalleryDialog)
- Iframe responsive sizing: width 100%, height responsive with max-height on desktop/tablet, full viewport height on mobile with internal scrolling
- Airtable iframe attributes preserved as provided (including non-standard `onmousewheel=""`)
- No new dependencies needed - all patterns exist in codebase

## Phase 1: Design Summary

- [data-model.md](./data-model.md): Documents the Feedback Dialog component interface and state
- [contracts/ui-contract.md](./contracts/ui-contract.md): Dialog props, events, and iframe embedding contract
- [quickstart.md](./quickstart.md): Manual validation scenarios for all viewport sizes and interactions

## Post-Design Constitution Re-check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. MERN Stack Alignment | PASS | Design uses existing stack and no new runtime dependencies. |
| II. MVC Separation | PASS | Purely frontend component addition. |
| III. Test-First Quality Gate | PASS | Validation scenarios cover all user flows. |
| IV. Security, Secrets, and Configuration Discipline | PASS | No secrets or configuration changes. |
| V. Responsive, Accessible Immersive Experience | PASS | Dialog is responsive, accessible, and follows existing patterns. |

**Gate Result**: PASS.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| None | N/A | All principles are satisfied with existing patterns. |