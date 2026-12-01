# API Contract: Admin Settings

**Feature**: 034-location-manager  
**Version**: 1.0.0  
**Base Path**: `/api/admin/settings`

---

## Authentication

All endpoints require:
- Valid JWT in `Authorization: Bearer <token>` header OR httpOnly cookie
- Admin role (`req.user.role === 'admin'`)
- Current password verification for any change

---

## Endpoints

### GET /api/admin/settings

**Description**: Retrieve current admin account settings (username, email).

**Response**: `200 OK`
```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "admin",
    "email": "admin@ciit.edu",
    "role": "admin",
    "createdAt": "2026-01-15T10:30:00.000Z",
    "lastLoginAt": "2026-12-01T09:00:00.000Z"
  }
}
```

**Error Responses**:
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Not an admin user
- `500 Internal Server Error`: Database read failure

---

### PUT /api/admin/settings

**Description**: Update admin username, email, and/or password. Current password required for any change.

**Request Body**:
```json
{
  "username": "new_admin",           // Optional, 3-50 chars, alphanumeric + underscore
  "email": "new@ciit.edu",           // Optional, valid email format
  "currentPassword": "current123",   // Required, verified via bcrypt
  "newPassword": "newSecurePass123"  // Optional, min 8 chars, max 128 chars
}
```

**Validation Rules**:
- At least one of `username`, `email`, or `newPassword` must be provided
- `currentPassword` is always required and must match stored hash
- `username`: unique, 3-50 chars, regex `^[a-zA-Z0-9_]+$`
- `email`: unique, valid email format (RFC 5322)
- `newPassword`: 8-128 chars (if provided)

**Response**: `200 OK`
```json
{
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "new_admin",
    "email": "new@ciit.edu",
    "role": "admin",
    "createdAt": "2026-01-15T10:30:00.000Z",
    "lastLoginAt": "2026-12-01T09:00:00.000Z"
  },
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."  // New JWT if username/email changed
}
```

**Behavior**:
- If `username` or `email` changed: new JWT issued with updated claims
- If only `newPassword` changed: existing JWT remains valid (or optionally invalidated)
- Password change: bcrypt hash updated, all other sessions could be invalidated (implementation choice)

**Error Responses**:
- `400 Bad Request`: Validation failed, no changes provided, currentPassword missing
- `401 Unauthorized`: Missing/invalid token OR currentPassword incorrect
- `403 Forbidden`: Not an admin user
- `409 Conflict`: Username or email already exists
- `500 Internal Server Error`: Database write failure, bcrypt error

---

## Shared Types

### AdminUserDTO
```typescript
interface AdminUserDTO {
  id: string;
  username: string;
  email: string;
  role: "admin";
  createdAt: string;      // ISO date
  lastLoginAt: string;    // ISO date
}
```

### SettingsUpdateRequest
```typescript
interface SettingsUpdateRequest {
  username?: string;
  email?: string;
  currentPassword: string;
  newPassword?: string;
}
```

### SettingsUpdateResponse
```typescript
interface SettingsUpdateResponse {
  user: AdminUserDTO;
  token?: string;  // Present when username or email changed
}
```

---

## Security Considerations

1. **Current Password Verification**: Prevents unauthorized changes if session is hijacked
2. **Unique Constraints**: Username and email enforced at database level
3. **Password Hashing**: bcrypt with cost factor ≥ 12
4. **JWT Rotation**: New token issued on identity change (username/email)
5. **Rate Limiting**: Stricter limits on settings endpoints (e.g., 10 req/min)
6. **Audit Logging**: Log all settings changes with admin ID, timestamp, fields changed

---

## Frontend Integration Notes

- Form should show current username/email as pre-filled values
- Current password field required for any submit
- New password field optional (leave blank to keep current)
- Show success toast on 200, error toast on 4xx/5xx
- If token returned, update stored JWT and refresh user context
- Disable submit while request in progress