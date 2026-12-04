# Deployment Guide

This guide covers deploying the CIIT Virtual Campus Tour to production.

## Topology

```text
Browser
  |
  | HTTPS, credentials included
  v
Vercel static frontend  --->  Render web service (Express API)  --->  MongoDB Atlas
  ciit-virtual-campus-tour.vercel.app       <backend>.onrender.com            <cluster>
```

- The frontend is built by Vercel and served as static files.
- 
- The backend is a separate always-running Node web service.
- The two origins are different, so CORS and cross-site cookies are required.
- The database is the same Atlas database that currently holds the administrator accounts.

## Required Settings

| Setting                  | Where set                                  | Required | Consumer              | Notes                                                                                                         |
| ------------------------ | ------------------------------------------ | -------- | --------------------- | ------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`    | Vercel Production and Preview environments | Yes      | Frontend build        | Full HTTPS backend origin, no trailing slash. Rebuild after changing.                                         |
| `MONGODB_URI`          | Backend host                               | Yes      | Backend startup       | **Your** MongoDB Atlas connection string (NOT Vercel's `STORAGE_MONGO_URI`). Contains admin accounts. |
| `MONGODB_NAME`         | Backend host                               | Yes      | Backend startup       | Database that contains the admin accounts.                                                                    |
| `JWT_SECRET`           | Backend host                               | Yes      | Backend startup guard | Existing required setting; keep a long random value.                                                          |
| `ACCESS_TOKEN_SECRET`  | Backend host                               | Yes      | Login/session         | Signs 15-minute access tokens.                                                                                |
| `REFRESH_TOKEN_SECRET` | Backend host                               | Yes      | Login/session         | Signs 7-day refresh tokens.                                                                                   |
| `NODE_ENV`             | Backend host                               | Yes      | Backend               | Set to `production`.                                                                                        |
| `CORS_ORIGINS`         | Backend host                               | Optional | Backend CORS          | Comma-separated extra origins, such as Vercel preview URLs.                                                   |
| `PORT`                 | Backend host                               | Optional | Backend               | Provided by the host; defaults to 3000 locally.                                                               |
| `MONGODB_DNS_SERVERS`  | Backend host                               | Optional | Backend startup       | Comma-separated DNS servers for Atlas connectivity.                                                           |

**Never commit** any value for `MONGODB_URI`, `JWT_SECRET`, `ACCESS_TOKEN_SECRET`, or `REFRESH_TOKEN_SECRET`.

## Render Service (Manual Setup via Dashboard)

Create a new Web Service in the Render dashboard with these settings:

| Setting           | Value                                                                                             |
| ----------------- | ------------------------------------------------------------------------------------------------- |
| Service type      | Web service                                                                                       |
| Runtime           | Node                                                                                              |
| Root directory    | `apps/backend`                                                                                  |
| Build command     | `npm install`                                                                                   |
| Start command     | `npm start`                                                                                     |
| Health check path | `/api/health`                                                                                   |
| Instance          | Always-on paid instance for production; free instances sleep and can exceed the login-time target |
| Auto deploy       | On push to the production branch                                                                  |

**Environment variables** (add in Render dashboard → Environment):

- `NODE_ENV=production`
- `MONGODB_URI` (your MongoDB Atlas connection string, NOT Vercel's `STORAGE_MONGO_URI`)
- `MONGODB_NAME`
- `JWT_SECRET`
- `ACCESS_TOKEN_SECRET`
- `REFRESH_TOKEN_SECRET`
- `CORS_ORIGINS` (optional, comma-separated Vercel preview URLs)
- `MONGODB_DNS_SERVERS` (optional)

No `render.yaml` Blueprint is used; all configuration is set manually in the Render dashboard.

## Vercel Project

- Confirm whether the Vercel project root is the repository root or `apps/frontend`.
- Set `VITE_API_BASE_URL` in both Production and Preview environments.
- The value must be the backend HTTPS origin, for example `https://ciit-api.onrender.com`, with no path and no trailing slash.
- Redeploy after changing the value; the old bundle keeps the old origin.
- The frontend `vercel.json` continues to rewrite only `/admin` and `/admin/*`; it must not rewrite `/api/*` to the static app.

### CORS and Cookies

- The backend allows `https://ciit-virtual-campus-tour.vercel.app` by default.
- Add every preview origin to `CORS_ORIGINS`, comma-separated, with no trailing slash.
- Do not use `*`; credentials require an explicit origin.
- Production cookies require HTTPS. A backend served over HTTP will not receive or set `SameSite=None; Secure` cookies.
- Some browsers block third-party cookies. If session restore fails after a successful login, the administrator must see a clear re-login message.

### Startup Rules

Outside `NODE_ENV=test`, the backend must refuse to start when any of these is missing:

- `MONGODB_URI`
- `MONGODB_NAME`
- `JWT_SECRET`
- `ACCESS_TOKEN_SECRET`
- `REFRESH_TOKEN_SECRET`

The error must name the missing setting and must not print its value. The MongoDB connection must succeed before the server listens.

## Verification Checklist

1. `GET https://<backend-host>/api/health` returns `200` with a database status.
2. `GET https://<backend-host>/welcome` returns the API welcome message.
3. A CORS preflight from the production frontend returns the exact origin, not `*`.
4. A login request from the production frontend returns `200` and sets both cookies.
5. A reload restores the session.
6. Logout clears the cookies.
7. The browser network panel shows zero `/api/*` requests to the Vercel origin.
8. A Vercel deployment with no `VITE_API_BASE_URL` fails during the build instead of publishing a broken login page.

## Why Admin Login Fails on Vercel (Root Cause)

**The backend is not deployed.** Your Vercel deployment only hosts the **frontend** (static files). When you try to login, the frontend makes a request to `https://ciit-virtual-campus-tour.vercel.app/api/admin/login`, but Vercel serves only static files - there's no backend API there. Vercel returns an HTML 404 page ("The page c..."), and the frontend tries to parse it as JSON, causing the "Unexpected token 'T'" error which becomes "Unable to reach the admin service. Please try again later."

### Key Architecture Problem

```
Current (Broken):
Browser → Vercel (static frontend) → /api/admin/login → Vercel returns HTML 404 → JSON parse error

Required (Fixed):
Browser → Vercel (static frontend) → /api/admin/login → Render (backend API) → MongoDB Atlas → Success
```

---

## Step-by-Step Fix Process

### Phase 1: Deploy Backend to Render

1. **Create a Render account** at https://render.com
2. **Create a new Web Service**:

   - Connect your GitHub repository
   - Root Directory: `apps/backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Health Check Path: `/api/health`
3. **Set these Environment Variables on Render** (do NOT commit them):

| Variable                 | Value                                                                              | Source             |
| ------------------------ | ---------------------------------------------------------------------------------- | ------------------ |
| `MONGODB_URI`          | Copy from **your** `MONGODB_URI` (NOT Vercel's `STORAGE_MONGODB_URI`)    | Your MongoDB Atlas |
| `MONGODB_NAME`         | Your database name (e.g., `ciit-virtual-campus-tour`)                            | Your MongoDB Atlas |
| `JWT_SECRET`           | Generate a long random string (32+ chars)                                          | Generate new       |
| `ACCESS_TOKEN_SECRET`  | Generate a long random string (32+ chars)                                          | Generate new       |
| `REFRESH_TOKEN_SECRET` | Generate a long random string (32+ chars)                                          | Generate new       |
| `NODE_ENV`             | `production`                                                                     | Fixed value        |
| `CORS_ORIGINS`         | `https://ciit-virtual-campus-tour.vercel.app` (add preview URLs comma-separated) | Your Vercel URL    |

> **Important**: Use **your** `MONGODB_URI` (the one you created), NOT Vercel's `STORAGE_MONGODB_URI`. Both point to MongoDB Atlas, but the admin accounts exist in YOUR database. Vercel's `STORAGE_MONGODB_URI` is for Vercel's storage integration, not your app's database.

4. **Deploy the Render service** and note the URL (e.g., `https://ciit-api.onrender.com`)
5. **Verify backend works**:

   - `GET https://<your-render-url>/api/health` → should return `{ "status": "ok", "mongodb": "connected" }`
   - `GET https://<your-render-url>/welcome` → should return welcome message

---

### Phase 2: Configure Vercel Frontend

1. **Go to Vercel Dashboard** → Your Project → Settings → Environment Variables
2. **Add `VITE_API_BASE_URL`** for both **Production** and **Preview** environments:

   - Value: `https://<your-render-url>` (e.g., `https://ciit-api.onrender.com`)
   - **No trailing slash**, **no path**, **HTTPS only**
3. **Redeploy the frontend** on Vercel (push a commit or trigger redeploy)

---

### Phase 3: Verify CORS Configuration

1. **On Render backend**, ensure `CORS_ORIGINS` includes:

   - `https://ciit-virtual-campus-tour.vercel.app` (production)
   - Any Vercel preview URLs (comma-separated)
2. **Check CORS works**:

   ```bash
   curl -H "Origin: https://ciit-virtual-campus-tour.vercel.app" \
        -H "Access-Control-Request-Method: POST" \
        -H "Access-Control-Request-Headers: Content-Type" \
        -X OPTIONS \
        https://<your-render-url>/api/admin/login
   ```

   Should return `Access-Control-Allow-Origin: https://ciit-virtual-campus-tour.vercel.app`

---

### Phase 4: Test Login

1. Open `https://ciit-virtual-campus-tour.vercel.app/admin/login`
2. Enter valid admin credentials
3. Should reach dashboard successfully

---

## Critical: Two MongoDB URIs Explained

| URI                                | Purpose                                                | Use for Backend?                                     |
| ---------------------------------- | ------------------------------------------------------ | ---------------------------------------------------- |
| `MONGODB_URI` (yours)            | Your MongoDB Atlas cluster with admin accounts         | **YES** - This is where your admins exist      |
| `STORAGE_MONGODB_URI` (Vercel's) | Vercel's managed MongoDB for their storage integration | **NO** - Different database, no admin accounts |

**Action**: Copy YOUR `MONGODB_URI` to Render's environment variables. Ignore Vercel's `STORAGE_MONGODB_URI` for this application.

---

## Verification Commands

After deployment, run these to verify:

```bash
# 1. Backend health
curl https://<your-render-url>/api/health

# 2. Backend welcome
curl https://<your-render-url>/welcome

# 3. CORS preflight
curl -H "Origin: https://ciit-virtual-campus-tour.vercel.app" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     https://<your-render-url>/api/admin/login

# 4. Test login with WRONG password (verifies body parsing works)
curl -X POST https://<your-render-url>/api/admin/login \
  -H "Content-Type: application/json" \
  -H "Origin: https://ciit-virtual-campus-tour.vercel.app" \
  -d '{"username":"admin","password":"wrongpassword"}' \
  -v

# Expected: {"error":{"code":"INVALID_CREDENTIALS","message":"Invalid username."}}
# This proves req.body is parsed correctly

# 5. Test login with REAL credentials (replace with actual admin credentials)
curl -X POST https://<your-render-url>/api/admin/login \
  -H "Content-Type: application/json" \
  -H "Origin: https://ciit-virtual-campus-tour.vercel.app" \
  -d '{"username":"YOUR_REAL_USERNAME","password":"YOUR_REAL_PASSWORD"}' \
  -v

# Expected: 200 OK with accessToken, user object, and Set-Cookie headers
```

### PowerShell (Windows) Version

```powershell
# Test login with WRONG password
curl -X POST https://<your-render-url>/api/admin/login -H "Content-Type: application/json" -H "Origin: https://ciit-virtual-campus-tour.vercel.app" -d '{"username":"admin","password":"wrongpassword"}' -v

# Test login with REAL credentials
curl -X POST https://<your-render-url>/api/admin/login -H "Content-Type: application/json" -H "Origin: https://ciit-virtual-campus-tour.vercel.app" -d '{"username":"YOUR_REAL_USERNAME","password":"YOUR_REAL_PASSWORD"}' -v
```

---

## Troubleshooting

| Symptom                                         | Likely cause                                                               | Check                                                                                           |
| ----------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `POST /api/admin/login 404` with an HTML body | `VITE_API_BASE_URL` is missing or still points at Vercel                 | Recheck the Vercel environment and redeploy.                                                    |
| `Unexpected token 'T', "The page c"...`       | A previous bundle is parsing Vercel's HTML 404 page                        | Confirm the new bundle uses the safe reader and the backend origin.                             |
| CORS error naming the frontend origin           | The backend allowlist does not include that deployment                     | Add the exact origin to `CORS_ORIGINS` and redeploy the backend.                              |
| Login succeeds but reload signs out             | Browser blocked the cross-site refresh cookie, or the backend is not HTTPS | Check the cookie in DevTools; confirm `SameSite=None; Secure` and HTTPS.                      |
| `401` on login with correct credentials       | Wrong database, missing admin account, or missing token secrets            | Check `MONGODB_URI`, `MONGODB_NAME`, `ACCESS_TOKEN_SECRET`, and `REFRESH_TOKEN_SECRET`. |
| Backend exits at startup                        | A required setting is missing                                              | Read the named setting in the log; never paste secret values into an issue.                     |
| Old behavior still appears after deploy         | Cached bundle                                                              | Hard reload and confirm the deployment hash in the network panel.                               |

## Node Version

The application requires Node.js 24.x (minimum 22.12) for both frontend and backend. Verify with `node --version` on the hosting platforms.

## Local Development

```powershell
npm install
npm run setup
Copy-Item apps/backend/.env.example apps/backend/.env
# Edit apps/backend/.env with real values
npm run dev
```

The Vite proxy sends `/api` requests to `http://localhost:3000` when `VITE_API_BASE_URL` is empty.
