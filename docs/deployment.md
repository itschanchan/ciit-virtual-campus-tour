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
- The backend is a separate always-running Node web service.
- The two origins are different, so CORS and cross-site cookies are required.
- The database is the same Atlas database that currently holds the administrator accounts.

## Required Settings

| Setting | Where set | Required | Consumer | Notes |
|---------|-----------|----------|----------|-------|
| `VITE_API_BASE_URL` | Vercel Production and Preview environments | Yes | Frontend build | Full HTTPS backend origin, no trailing slash. Rebuild after changing. |
| `MONGODB_URI` | Backend host | Yes | Backend startup | Copy the same connection string exposed by Vercel Storage as `STORAGE_MONGO_URI`. |
| `MONGODB_NAME` | Backend host | Yes | Backend startup | Database that contains the admin accounts. |
| `JWT_SECRET` | Backend host | Yes | Backend startup guard | Existing required setting; keep a long random value. |
| `ACCESS_TOKEN_SECRET` | Backend host | Yes | Login/session | Signs 15-minute access tokens. |
| `REFRESH_TOKEN_SECRET` | Backend host | Yes | Login/session | Signs 7-day refresh tokens. |
| `NODE_ENV` | Backend host | Yes | Backend | Set to `production`. |
| `CORS_ORIGINS` | Backend host | Optional | Backend CORS | Comma-separated extra origins, such as Vercel preview URLs. |
| `PORT` | Backend host | Optional | Backend | Provided by the host; defaults to 3000 locally. |
| `MONGODB_DNS_SERVERS` | Backend host | Optional | Backend startup | Comma-separated DNS servers for Atlas connectivity. |

**Never commit** any value for `MONGODB_URI`, `JWT_SECRET`, `ACCESS_TOKEN_SECRET`, or `REFRESH_TOKEN_SECRET`.

## Render Service

| Setting | Value |
|---------|-------|
| Service type | Web service |
| Runtime | Node |
| Root directory | `apps/backend` |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Instance | Always-on paid instance for production; free instances sleep and can exceed the login-time target |
| Auto deploy | On push to the production branch |

The `render.yaml` Blueprint records these values. Secret values use `sync: false` so Render prompts for them instead of storing them in the repository.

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