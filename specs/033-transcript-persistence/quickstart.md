# Quickstart: Validating Transcript Persistence Across Floors

This guide proves the feature works end-to-end. It references the data model and storage contract rather than duplicating them.

- Data model: [data-model.md](./data-model.md)
- Storage contract: [contracts/transcript-storage.md](./contracts/transcript-storage.md)
- Feature spec: [spec.md](./spec.md)

## Prerequisites

- Node.js LTS and npm installed.
- Dependencies installed from the repo root:

```bash
npm install
npm run setup
```

- Backend environment (only needed for the full tour; the frontend tests run without it):

```bash
Copy-Item apps/backend/.env.example apps/backend/.env
```

## Automated validation

Run the focused tests for this feature:

```bash
npm --prefix apps/frontend run test -- transcriptStorage.test.js FloatingMenu.test.jsx
```

Run the full frontend suite and lint before merging:

```bash
npm --prefix apps/frontend run test
npm run lint
```

Expected outcomes:

- `transcriptStorage` unit tests pass (round-trip, defaults, invalid JSON, throwing storage, per-floor isolation).
- `FloatingMenu` tests pass, including new persistence cases (state preserved across floor change, per-floor scroll restore, scroll writes, recording-change reset, storage-unavailable fallback).
- Lint reports no new errors from the changed files.

## Manual validation (browser)

Start the frontend:

```bash
npm run dev
```

Then, in the tour:

### Scenario A — Open state persists across floor switches (US1 / FR-001–FR-003)
1. On a floor with narration (e.g., LG), open the transcript.
2. Switch to another narrated floor (e.g., UG).
3. **Expected**: the transcript stays open and shows UG's transcript.
4. Close the transcript, then switch floors again.
5. **Expected**: the transcript stays closed.

### Scenario B — Per-floor reading position (US2 / FR-004–FR-007)
1. Open the transcript on LG and scroll partway down.
2. Switch to UG (scroll it to a different position).
3. Return to LG.
4. **Expected**: LG's transcript is restored to its earlier scroll position; UG retains its own.
5. Visit a floor you never scrolled.
6. **Expected**: its transcript starts at the top.

### Scenario C — Durable across reload (US3 / FR-008)
1. Open and scroll the transcript on LG.
2. Reload the page.
3. **Expected**: the transcript is open on LG at the same scroll position.

### Scenario D — Graceful degradation (FR-009–FR-011)
1. Change the narration recording for a floor (if test content allows).
2. **Expected**: that floor's transcript starts at the top; no stale position.
3. Disable storage / use a private window where storage is blocked.
4. **Expected**: the tour still works; the transcript simply is not remembered; no error is shown.

## Definition of done for validation

- All automated tests and lint pass.
- Scenarios A–D behave as described on desktop, tablet, and mobile viewports.
- No console errors appear when storage is unavailable.
