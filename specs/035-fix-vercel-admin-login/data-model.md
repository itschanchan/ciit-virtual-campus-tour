# Data Model: Fix Vercel Admin Login

**Feature**: 035-fix-vercel-admin-login  
**Date**: 2026-12-04

---

## Overview

This feature is a deployment and client-routing fix. It introduces no new database collections, fields, indexes, or migrations. The existing administrator account and session model remain the source of truth.

## Existing Entity: Admin account

**Storage**: MongoDB, `Admin` model in `apps/backend/models/Admins.js`.

| Field | Type | Rules |
|-------|------|-------|
| `_id` | ObjectId | Primary identifier. |
| `username` | String | Required, unique, trimmed, lowercased. Used at login. |
| `email` | String | Required, unique, trimmed, lowercased. |
| `password` | String | Required; bcrypt hash; never returned in API responses. |
| `first_name` | String | Required. |
| `last_name` | String | Required. |
| `date_of_birth` | Date | Required. |
| `address` | String | Required. |
| `contact_number` | String | Required. |
| `is_active` | Boolean | Defaults to `true`; inactive accounts must not receive a session. |
| `createdAt`, `updatedAt` | Date | Managed by Mongoose timestamps. |

**Relationships**: An admin account owns zero or more active sessions. Sessions are stateless tokens and are not stored as separate database records.

**Validation rules**:
- Login requires a matching username and a password that passes the model's bcrypt comparison.
- A missing account and a wrong password both produce the same invalid-credentials response.
- No account is created or modified by this feature.

## Transient Entity: Admin session

**Storage**: Browser cookies plus signed JSON Web Tokens. No database record.

| Credential | Lifetime | Cookie rules | Purpose |
|------------|----------|--------------|---------|
| Access token (`token`) | 15 minutes | `httpOnly`, `Secure`, `SameSite=None` in production | Authenticates protected API requests. |
| Refresh token (`refreshToken`) | 7 days | `httpOnly`, `Secure`, `SameSite=None` in production, `Max-Age` set | Restores the session and issues a new access token. |

**State transitions**:

1. **Anonymous**: No valid session. Protected admin pages redirect to `/admin/login`.
2. **Authenticating**: The login form disables submission while the request is in flight.
3. **Authenticated**: Login returns the admin profile and the browser stores both cookies. The frontend keeps the tab-session marker and the in-memory user.
4. **Restoring**: On a reload in the same tab, the frontend calls `GET /api/admin/session` with credentials and receives the admin profile.
5. **Expired or rejected**: A missing, invalid, or expired refresh token clears the frontend session and returns the administrator to the login page.
6. **Signed out**: Logout clears both cookies and the tab-session marker.

**Validation rules**:
- The refresh token signature and expiry are verified before the administrator is loaded.
- The administrator must still exist and be active.
- The browser must allow the cross-site session cookie; if it does not, the user sees a readable re-login message.
- No token value is stored in `localStorage`, logged, or written to the repository.

## Configuration Entity: Deployment configuration

**Storage**: Hosting environment variables only.

| Setting | Consumer | Required | Purpose |
|---------|----------|----------|---------|
| `VITE_API_BASE_URL` | Frontend build | Yes on Vercel | Public origin of the backend service. |
| `MONGODB_URI` | Backend | Yes | MongoDB Atlas connection string. |
| `MONGODB_NAME` | Backend | Yes | Database name that contains the admin accounts. |
| `JWT_SECRET` | Backend | Yes | Existing startup guard and compatibility fallback. |
| `ACCESS_TOKEN_SECRET` | Backend | Yes | Signs short-lived access tokens. |
| `REFRESH_TOKEN_SECRET` | Backend | Yes | Signs long-lived refresh tokens. |
| `NODE_ENV` | Backend | Yes | Must be `production` on the deployed service. |
| `CORS_ORIGINS` | Backend | Optional | Comma-separated extra frontend origins, such as Vercel previews. |
| `PORT` | Backend | Optional | Provided by the hosting platform; defaults to 3000. |
| `MONGODB_DNS_SERVERS` | Backend | Optional | Custom DNS servers for Atlas connectivity. |

**Validation rules**:
- No value is committed to the repository or exposed to the client.
- `VITE_API_BASE_URL` must be an HTTPS origin in production and must not include a trailing slash.
- `MONGODB_URI` must start with `mongodb://` or `mongodb+srv://`.
- The backend refuses to start when a required setting is missing outside test mode.
- The allowed-origins list is explicit and never a wildcard.

## Data Impact

- **New collections**: None.
- **New fields**: None.
- **New indexes**: None.
- **Migrations**: None.
- **Data seeding**: None. The administrator account must already exist in the target database.
