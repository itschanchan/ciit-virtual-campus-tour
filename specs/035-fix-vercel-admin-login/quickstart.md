# Quickstart: Fix Vercel Admin Login

**Feature**: 035-fix-vercel-admin-login  
**Date**: 2026-12-04

---

## Prerequisites

- Node.js 24.x (minimum 22.12) and npm.
- Access to the MongoDB Atlas database that contains the administrator account.
- A Render account (or an equivalent always-running Node host).
- Access to the Vercel project that builds the frontend.
- The administrator username and password.
- No new dependency installation is required.

---

## Local Setup

From the repository root:

```powershell
npm install
npm run setup
Copy-Item apps/backend/.env.example apps/backend/.env
```

Fill `apps/backend/.env` with the Atlas connection and signing settings. Do not commit it.

For local development, leave `VITE_API_BASE_URL` empty in `apps/frontend/.env`; the Vite proxy sends `/api` requests to `http://localhost:3000`.

Start both applications:

```powershell
npm run dev
```

Open the frontend URL printed by Vite and go to `/admin/login`.

---

## Local Validation

| Command | Expected result |
|---------|-----------------|
| `npm --prefix apps/backend run test` | Backend tests pass, including missing-secret startup cases. |
| `npm --prefix apps/frontend run test` | Frontend tests pass, including non-JSON login handling. |
| `npm run lint` | No ESLint errors. |
| `npm run verify:content` | Catalog and assets remain valid. |

Manual checks:

1. Sign in with valid credentials and confirm the dashboard loads.
2. Sign in with a wrong password and confirm a readable message.
3. Reload the admin page and confirm the session survives.
4. Sign out and confirm protected pages redirect to the login page.
5. Open the gallery and transcript surfaces and confirm no console parse errors.

---

## Production Deployment

### 1. Deploy the backend

1. Create a Render Blueprint from the repository; it reads `render.yaml`.
2. Confirm the service root is `apps/backend`, the start command is `npm start`, and the health check is `/api/health`.
3. Set the required environment settings:
   - `MONGODB_URI` (copy the Atlas connection string from Vercel's `STORAGE_MONGO_URI`)
   - `MONGODB_NAME`
   - `JWT_SECRET`
   - `ACCESS_TOKEN_SECRET`
   - `REFRESH_TOKEN_SECRET`
   - `NODE_ENV=production`
4. Add any Vercel preview origins to `CORS_ORIGINS`, comma-separated.
5. Deploy and wait for the health check to pass.

Verify:

```powershell
Invoke-RestMethod https://<backend-host>/api/health
Invoke-RestMethod https://<backend-host>/welcome
```

Expected: both return JSON, and `/api/health` reports the database as connected.

### 2. Configure the frontend

1. Open the Vercel project settings and confirm the project root.
2. Add `VITE_API_BASE_URL=https://<backend-host>` to Production and Preview environments. Use a staging backend for untrusted previews rather than the production database.
3. Confirm the value has no trailing slash and uses HTTPS.
4. Redeploy the frontend.
5. Confirm the deployment did not fail for a missing API origin.

### 3. Verify the deployed flow

Open `https://ciit-virtual-campus-tour.vercel.app/admin/login` and run the scenarios below.

---

## Validation Scenarios

### Scenario 1: Valid administrator login (SC-001)

**Steps**:
1. Open the production login page in a clean browser session.
2. Enter valid credentials and submit.
3. Watch the Network panel.

**Expected**:
- `POST https://<backend-host>/api/admin/login` returns `200`.
- The request URL is the backend origin, not the Vercel origin.
- The dashboard loads on the first attempt within 10 seconds.
- No JSON parse error appears in the console.

### Scenario 2: Invalid credentials (SC-005)

**Steps**:
1. Open the login page.
2. Enter a valid username and a wrong password.
3. Submit.

**Expected**:
- The API returns `401` with a readable message.
- The page shows the message and does not crash.
- No token or database detail is shown.

### Scenario 3: Session survives reload (SC-004)

**Steps**:
1. Sign in successfully.
2. Reload the browser.
3. Return to `/admin`.

**Expected**:
- `GET https://<backend-host>/api/admin/session` returns `200`.
- The dashboard remains accessible without signing in again.

### Scenario 4: Logout clears the session (FR-006)

**Steps**:
1. Sign in and open the admin dashboard.
2. Click Sign out.
3. Open `/admin` directly.

**Expected**:
- Logout returns `200`.
- The login page appears.
- The protected page does not expose admin content.

### Scenario 5: Non-JSON failure is readable (FR-007)

**Steps**:
1. Temporarily point `VITE_API_BASE_URL` at a host that returns an HTML 404 page, or stop the backend.
2. Try to sign in.

**Expected**:
- The page shows "Unable to reach the admin service. Please try again later."
- The console does not show `Unexpected token 'T'` or a JSON parse crash.
- Restore the correct value and redeploy afterward.

### Scenario 6: All API features use the backend (FR-008, SC-003)

**Steps**:
1. Sign in on production.
2. Open the gallery manager, the public gallery, the transcript surfaces, and the analytics panel.
3. Watch the Network panel.

**Expected**:
- Every `/api/*` request targets the backend origin.
- No `/api/*` request is served by the Vercel static host.
- No 404 HTML response reaches `response.json()`.

### Scenario 7: Backend outage degrades gracefully (SC-007)

**Steps**:
1. Open the public tour while the backend is stopped or unreachable.
2. Open the gallery and transcript surfaces.

**Expected**:
- The panorama, sidebar, and tour navigation remain usable.
- The gallery and transcript surfaces show a clear unavailable state.
- The page does not crash or loop on retries.

### Scenario 8: Missing production configuration is caught (FR-009)

**Steps**:
1. On a preview branch, remove `VITE_API_BASE_URL` from the Vercel build environment.
2. Trigger a deployment.

**Expected**:
- The build fails with a message naming `VITE_API_BASE_URL`.
- The broken build is not published as the production login page.

---

## Troubleshooting

| Symptom | Likely cause | Check |
|---------|--------------|-------|
| `POST /api/admin/login 404` with an HTML body | `VITE_API_BASE_URL` is missing or still points at Vercel | Recheck the Vercel environment and redeploy. |
| `Unexpected token 'T', "The page c"...` | A previous bundle is parsing Vercel's HTML 404 page | Confirm the new bundle uses the safe reader and the backend origin. |
| CORS error naming the frontend origin | The backend allowlist does not include that deployment | Add the exact origin to `CORS_ORIGINS` and redeploy the backend. |
| Login succeeds but reload signs out | Browser blocked the cross-site refresh cookie, or the backend is not HTTPS | Check the cookie in DevTools; confirm `SameSite=None; Secure` and HTTPS. |
| `401` on login with correct credentials | Wrong database, missing admin account, or missing token secrets | Check `MONGODB_URI`, `MONGODB_NAME`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET`. |
| Backend exits at startup | A required setting is missing | Read the named setting in the log; never paste secret values into an issue. |
| Old behavior still appears after deploy | Cached bundle | Hard reload and confirm the deployment hash in the network panel. |

---

## Key References

- [Admin authentication API contract](./contracts/admin-auth-api.md)
- [Deployment configuration contract](./contracts/deployment-config.md)
- [Data model](./data-model.md)
- [Research decisions](./research.md)
