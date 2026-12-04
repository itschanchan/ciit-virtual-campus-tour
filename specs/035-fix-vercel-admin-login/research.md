# Research: Fix Vercel Admin Login

**Feature**: 035-fix-vercel-admin-login  
**Date**: 2026-12-04

---

## Research Tasks

### 1. Root cause of the 404 and JSON parse error

**Question**: Why does `POST https://ciit-virtual-campus-tour.vercel.app/api/admin/login` return 404, and why does the browser report `Unexpected token 'T'`?

**Findings**:
- `apps/frontend/src/lib/api.js` returns an empty base URL when `VITE_API_BASE_URL` is unset, so `buildApiUrl('/api/admin/login')` returns `/api/admin/login`.
- `apps/frontend/.env` contains an empty `VITE_API_BASE_URL`, and no production value is recorded in the repository.
- Vercel serves the static Vite build. The root `vercel.json` rewrites only `/admin` and `/admin/*` to `index.html`; there is no `/api` function or proxy.
- Vercel therefore returns an HTML 404 page beginning with "The page c...".
- `AuthContext.login` calls `response.json()` unconditionally, so the HTML response becomes a parse error rather than a readable login error.

**Decision**: Fix the missing production API origin and the unsafe response parsing together. Neither change alone removes both console errors.

**Alternatives considered**:
- Only setting `VITE_API_BASE_URL`: removes the 404 but leaves `response.json()` fragile for future HTML/error responses.
- Only adding a Vercel `/api` rewrite: still requires a reachable backend origin and does not fix the missing base URL.

---

### 2. Backend hosting model

**Question**: Where should the Express backend run in production?

**Findings**:
- The backend is a long-running Express 5 server. `apps/backend/index.js` awaits `connectDB()` before `app.listen()`.
- Login uses `refreshToken` and `token` cookies with `SameSite=None; Secure` in production. CORS is an explicit allowlist with credentials.
- `apps/backend` has a standard `npm start` script and a `/api/health` endpoint.
- There is no serverless entry point, connection caching layer, or platform-specific deployment configuration.

**Decision**: Deploy `apps/backend` as a separate, always-running Render web service, described by a `render.yaml` Blueprint at the repository root. The Vercel frontend points at that service through `VITE_API_BASE_URL`.

**Rationale**:
- It matches the existing server lifecycle and cookie/CORS design.
- It needs no serverless refactor and no new dependency.
- Render supports native Node services, environment variables, health checks, and Blueprint configuration.
- An always-on instance satisfies SC-001; a free instance that spins down is acceptable only for staging because its cold start violates the login-time target.

**Alternatives considered**:
- **Vercel serverless function**: same-origin cookies are simpler, but it requires a new serverless entry point, Mongoose connection caching, removal or guarding of `app.listen`, and platform-specific behavior.
- **Vercel rewrite proxy to an external backend**: avoids CORS and the frontend base URL, but adds an edge-proxy failure surface and leaves the frontend coupled to Vercel routing.
- **Railway or Fly.io**: both can host the service, but Render provides the simplest declarative Node service configuration for this repository. The deployment guide can note the equivalent settings.

---

### 3. Frontend API origin configuration

**Question**: How should the frontend learn the backend address in production?

**Findings**:
- The existing helper already reads `import.meta.env.VITE_API_BASE_URL`.
- Vite exposes only variables prefixed with `VITE_` to the client.
- The value is embedded at build time, so every environment change needs a redeploy.
- Preview deployments need their own allowed origins on the backend.

**Decision**:
- Keep `VITE_API_BASE_URL` as the single production frontend setting.
- Normalize whitespace and trailing slashes.
- Require an HTTPS URL for Vercel production builds.
- Set the value separately for Vercel Production and Preview environments.
- Add preview origins to the backend `CORS_ORIGINS` allowlist.

**Alternatives considered**:
- Runtime configuration fetched from a file: avoids rebuilds but adds a new endpoint and a bootstrap failure mode.
- Hardcoded backend URL: violates environment discipline and breaks local development.
- Deriving the API origin from the browser host: production and backend hosts differ, so this would recreate the 404.

---

### 4. Preventing the misconfiguration from recurring

**Question**: How can a deployment without an API origin fail visibly instead of serving a broken login?

**Findings**:
- The current build succeeds with an empty `VITE_API_BASE_URL`.
- Vercel sets `VERCEL=1` during its builds.
- The frontend build is the last point where the missing value can be caught before users see the broken page.

**Decision**: Add a build-time guard in `apps/frontend/vite.config.js`. When `VERCEL=1` and the mode is production, validate that `VITE_API_BASE_URL` is present and uses `https:`. Throw a clear error that names the missing setting. Keep local builds usable without the variable.

**Alternatives considered**:
- Runtime-only error page: still deploys a broken application and is easier to miss.
- Failing every production build: safer in general, but breaks local `npm run build` workflows that do not target Vercel.
- A console warning: not visible enough to deployment maintainers.

---

### 5. Cross-origin authentication and cookies

**Question**: Will login and session restore work when the frontend and backend are on different origins?

**Findings**:
- `AuthController` sets `refreshToken` and `token` with `httpOnly`, `secure`, and `sameSite: 'none'` when `NODE_ENV=production`.
- The frontend sends `credentials: 'include'` for auth requests.
- The backend CORS configuration allows the production Vercel origin and credentials.
- Browsers require HTTPS for `SameSite=None; Secure` cookies.
- Some privacy settings block third-party cookies; session restore can fail even when login succeeds.

**Decision**: Keep the existing cookie and CORS design. Add preview origins through `CORS_ORIGINS`, require HTTPS, and surface a clear re-login message when the browser blocks the session cookie.

**Alternatives considered**:
- Same-origin proxy through Vercel: removes cross-site cookies but conflicts with the chosen separate-host design.
- Token storage in `localStorage`: weaker against XSS and conflicts with the existing httpOnly cookie design.
- Wildcard CORS: violates Constitution Principle IV and the explicit-allowlist requirement.

---

### 6. Backend startup validation

**Question**: Which settings must the deployed backend have before it accepts traffic?

**Findings**:
- `connectDB()` already validates `MONGODB_URI` and requires `MONGODB_NAME` for the database name.
- `index.js` explicitly exits when `JWT_SECRET` is missing.
- `AuthService.login` signs the access token with `ACCESS_TOKEN_SECRET` and the refresh token with `REFRESH_TOKEN_SECRET`.
- `verifyToken` falls back to `JWT_SECRET` only when `ACCESS_TOKEN_SECRET` is absent.
- Missing access or refresh secrets currently produce a login failure instead of a startup failure.

**Decision**: Validate `MONGODB_URI`, `MONGODB_NAME`, `JWT_SECRET`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET` before `app.listen()` when `NODE_ENV` is not `test`. Log only the missing variable name, never its value. Keep `JWT_SECRET` for the existing guard and compatibility.

**Alternatives considered**:
- Rely on login failures: harder to diagnose and violates the constitution's fail-fast requirement.
- Remove `JWT_SECRET`: would change the existing configuration contract and tests; not needed for this fix.
- Log the configured values: violates the secret-handling rule.

---

### 7. Safe response parsing and error messages

**Question**: How should the frontend handle HTML error pages, empty responses, and network failures?

**Findings**:
- `AuthContext.login` and `adminLocationsApi.parseResponse` call `response.json()` unconditionally.
- `gallery.js` already has a safe reader, but `client.js`, `publicTranscripts.js`, and `floorStates.js` parse success responses directly.
- The login page already displays `error.message`, so a clear thrown message is enough.
- The tour's floor-state call already catches failures and falls back to built-in rules.

**Decision**:
- Add a shared `readJson(response)` helper that reads text and returns parsed JSON or `null`.
- Use it in auth, admin locations, transcripts, floor states, health, and analytics clients.
- Map non-JSON, HTTP, and network failures to short messages such as "Unable to reach the admin service. Please try again later."
- Keep technical status details out of the user-facing text.

**Alternatives considered**:
- Check `Content-Type` only: does not handle mislabeled or empty responses.
- Catch every error at the page level: spreads parsing logic and leaves other clients fragile.
- Show raw status text: less helpful to administrators.

---

### 8. Consolidating API clients

**Question**: Which frontend modules still bypass the shared API origin?

**Findings**:
- `src/api/gallery.js` uses literal `/api/gallery` paths.
- `src/api/client.js` uses literal `/api/health` and `/api/analytics/summary` paths.
- `adminLocationsApi.js`, `publicTranscripts.js`, `floorStates.js`, `AuthContext.jsx`, and `lib/analytics.js` already use `buildApiUrl`.

**Decision**: Route `gallery.js` and `client.js` through `buildApiUrl` as well. This completes FR-008 and ensures production requests cannot silently fall back to the static host.

**Alternatives considered**:
- Fix only login: leaves gallery and analytics broken in production.
- Duplicate base-URL logic per client: invites the same drift again.

---

### 9. Deployment documentation

**Question**: What must a maintainer know to deploy and troubleshoot this feature?

**Findings**:
- The repository has no deployment guide for the backend host.
- `apps/backend/.env.example` lists most secrets but does not explain which host consumes them.
- The README covers local setup but not production topology.
- Vercel's `STORAGE_MONGO_URI` is a storage-integration name, while the backend reads `MONGODB_URI`.

**Decision**: Add `docs/deployment.md` with a configuration table, Render setup steps, Vercel environment steps, CORS preview guidance, and troubleshooting for 404, CORS, cookie, and 401 symptoms. Link it from the README. Do not record any secret values.

**Alternatives considered**:
- Put the details only in the spec: future maintainers look in project docs, not feature specs.
- Put secrets in `.env.example`: violates the repository policy.

---

### 10. Testing strategy

**Question**: Which tests prove the regression is fixed and prevent it from returning?

**Findings**:
- Backend startup tests spawn a child process and assert exit behavior.
- Frontend login tests mock `fetch` and assert redirects and messages.
- There is no test for `buildApiUrl` or for a non-JSON login response.
- Backend tests already set `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` through `vitest.config.js`.

**Decision**:
- Backend: add startup cases for missing `ACCESS_TOKEN_SECRET` and missing `REFRESH_TOKEN_SECRET`; keep the existing missing `MONGODB_URI` case.
- Frontend: add `src/tests/api.test.js` for URL normalization, production validation, and `readJson` with HTML, empty, and valid JSON bodies.
- Frontend: add a login regression test where `fetch` returns a 404 HTML response and the page shows a readable service message without a parse error.
- Keep the existing valid-login and invalid-credentials tests passing.

**Alternatives considered**:
- End-to-end browser tests: valuable but the repository has no browser test runner; adding one is out of scope and would introduce a dependency.
- Manual-only verification: does not satisfy Constitution Principle III.

---

## Consolidation

All unknowns from the Technical Context are resolved. The plan uses the existing MERN stack, adds no runtime dependency, and keeps deployment configuration outside source control values. The remaining work is implementation and verification.
