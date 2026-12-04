# Contract: Admin Authentication API

**Feature**: 035-fix-vercel-admin-login  
**Base URL**: The deployed backend origin configured by `VITE_API_BASE_URL`.  
**Transport**: HTTPS with credentials.

---

## Cross-Origin Rules

- The frontend sends `credentials: 'include'`.
- The backend responds with `Access-Control-Allow-Credentials: true`.
- The backend returns an explicit `Access-Control-Allow-Origin` for each allowed frontend origin, never `*`.
- Allowed origins are the production Vercel origin plus any origins listed in `CORS_ORIGINS`.
- `POST` requests with JSON bodies are preceded by a successful CORS preflight.

## Cookies

| Cookie | Set on | Attributes | Cleared on |
|--------|--------|------------|------------|
| `refreshToken` | Successful login and refresh | `HttpOnly`, `Secure`, `SameSite=None`, `Max-Age=604800` in production | Logout |
| `token` | Successful login, session restore, and refresh | `HttpOnly`, `Secure`, `SameSite=None` in production | Logout |

In non-production environments the cookies use `SameSite=Strict` and `Secure=false` for local development.

---

## POST /api/admin/login

Authenticates an administrator and starts a session.

**Request**:

```json
{
  "username": "admin",
  "password": "correct horse battery staple"
}
```

**Success** `200`:

```json
{
  "status": "success",
  "message": "Login successful",
  "accessToken": "<short-lived-token>",
  "user": {
    "id": "<admin-id>",
    "username": "admin",
    "email": "admin@ciit.edu.ph",
    "role": "admin"
  }
}
```

**Failure** `401`:

```json
{
  "error": {
    "code": "INVALID_CREDENTIALS",
    "message": "Error during login: Invalid username."
  }
}
```

**Rules**:
- The response sets `refreshToken` and `token` cookies on success.
- Missing, unknown, or wrong credentials all return `401` and must not reveal which part failed.
- The frontend must not display stack traces or token values.

---

## GET /api/admin/session

Restores the current administrator from the refresh cookie.

**Request**: No body. Requires the `refreshToken` cookie.

**Success** `200`:

```json
{
  "user": {
    "id": "<admin-id>",
    "username": "admin",
    "email": "admin@ciit.edu.ph",
    "role": "admin"
  }
}
```

**Failure** `401`:

```json
{
  "error": "No active session"
}
```

or

```json
{
  "error": "Invalid session"
}
```

**Rules**:
- Success refreshes the short-lived `token` cookie.
- The frontend clears the local tab-session marker on `401`.
- If the browser blocks the cookie, the frontend treats the session as signed out and shows the login page.

---

## POST /api/admin/refresh

Issues a new access token from the refresh cookie.

**Request**: No body. Requires the `refreshToken` cookie.

**Success** `200`:

```json
{
  "status": "success",
  "accessToken": "<short-lived-token>"
}
```

**Failure** `401`:

```json
{
  "error": "Invalid or expired refresh token"
}
```

**Rules**:
- Success refreshes the `token` cookie.
- The frontend retries the original request once after a successful refresh.
- The frontend does not retry indefinitely.

---

## POST /api/admin/logout

Clears the session.

**Request**: No body. Cookies are optional.

**Success** `200`:

```json
{
  "status": "success",
  "message": "Logout successful"
}
```

**Rules**:
- The response clears `refreshToken` and `token` with the same cookie options used to set them.
- The frontend clears the tab-session marker and the in-memory user even if the request fails.

---

## Frontend Error Contract

The frontend must handle four response classes:

| Response class | Example | Required behavior |
|----------------|---------|-------------------|
| JSON success | `200` with the bodies above | Use the payload. |
| JSON error | `401` with `{ "error": ... }` | Show `error.message` when present; otherwise show a generic credentials message. |
| Non-JSON error | HTML 404, proxy error page, empty body | Show "Unable to reach the admin service. Please try again later." Do not call `response.json()` directly. |
| Network failure | DNS failure, timeout, blocked CORS | Show the same service-unavailable message. Do not crash the page. |

## Verification

- A valid login returns `200`, sets both cookies, and reaches the dashboard.
- An invalid login returns `401` with a readable message.
- A missing or expired session returns `401` from `/api/admin/session`.
- Logout returns `200` and clears both cookies.
- An HTML 404 from a misconfigured origin produces a readable message, not `Unexpected token 'T'`.
- A disallowed origin receives no permissive CORS header.
