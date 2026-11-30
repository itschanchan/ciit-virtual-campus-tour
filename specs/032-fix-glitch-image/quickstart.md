# Quickstart: Validate the glitch.png Image Fix

## Purpose

Runnable validation scenarios proving `glitch.png` loads without a 404 on the deployed Vercel campus tour, both locally and in production.

## Prerequisites

- Frontend dev server running (`npm run dev` in the workspace root, or `apps/frontend` independently).
- `glitch.png` present at `apps/frontend/public/assets/glitch.png`.
- `src/index.css` references `url('/assets/glitch.png')` in all 3 locations.
- Existing frontend lint and test suite pass.

## Validation Scenarios

### Scenario 1: glitch.png serves at /assets/glitch.png locally

1. Start the frontend dev server.
2. Open `http://localhost:<port>/assets/glitch.png` in the browser.
3. Confirm the image displays (HTTP 200, not a 404 or broken image).

**Expected outcome**: `glitch.png` loads at `/assets/glitch.png` in local development.

### Scenario 2: Campus tour page displays glitch.png without a broken image

1. Open the campus tour page that references `glitch.png` (via `src/index.css`).
2. Confirm the image renders where expected (no broken-image icon).
3. Inspect network requests: confirm `GET /assets/glitch.png` returns HTTP 200.

**Expected outcome**: `glitch.png` displays correctly on the tour page.

### Scenario 3: Page refresh preserves the image

1. On the campus tour page, refresh the browser.
2. Confirm `glitch.png` still loads (HTTP 200) after refresh.

**Expected outcome**: Refresh does not cause `glitch.png` to 404.

### Scenario 4: Production build includes glitch.png at /assets/glitch.png

1. Run the frontend build (`npm --prefix apps/frontend run build`).
2. Inspect `apps/frontend/dist/` for `glitch.png` under an assets path.
3. Confirm the built `index.css` references `/assets/glitch.png` (not a bare `url('glitch.png')`).

**Expected outcome**: The production build contains `glitch.png` and the CSS references the correct URL.

### Scenario 5: No new lint or test failures

1. Run frontend lint (`npm run lint`).
2. Run the frontend test suite (`npm --prefix apps/frontend run test`).
3. Confirm no new errors or failures introduced by the change.

**Expected outcome**: Lint and tests pass with no new failures.

## Verification Command

No dedicated test command is added by this feature. Run the existing frontend test suite (`npm --prefix apps/frontend run test`) and lint (`npm run lint`) and confirm no new failures, plus the quickstart scenarios above.

## References

- Spec: [spec.md](./spec.md)
- Research decisions: [research.md](./research.md)
- Data model: [data-model.md](./data-model.md)
