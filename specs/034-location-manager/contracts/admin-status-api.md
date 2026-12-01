# API Contract: Admin Backend Status

**Feature**: 034-location-manager  
**Version**: 1.0.0  
**Base Path**: `/api/admin/status`

---

## Authentication

All endpoints require:
- Valid JWT in `Authorization: Bearer <token>` header OR httpOnly cookie
- Admin role (`req.user.role === 'admin'`)

---

## Endpoints

### GET /api/admin/status

**Description**: Retrieve current backend health status for MongoDB, analytics indexes, and API.

**Response**: `200 OK`
```json
{
  "mongodb": "connected",
  "analyticsIndexes": "ensured",
  "api": "running",
  "checkedAt": "2026-12-01T09:45:30.123Z"
}
```

**Field Values**:

| Field | Possible Values | Description |
|-------|----------------|-------------|
| mongodb | "connected" \| "disconnected" \| "connecting" \| "error" | Mongoose connection state |
| analyticsIndexes | "ensured" \| "missing" \| "error" | Whether required analytics indexes exist |
| api | "running" \| "degraded" | API server status (always "running" if responding) |
| checkedAt | ISO 8601 timestamp | When this status was checked |

**MongoDB State Mapping**:
- `0` (disconnected) → "disconnected"
- `1` (connected) → "connected"
- `2` (connecting) → "connecting"
- `3` (disconnecting) → "disconnected"
- `99` (uninitialized) → "error"

**Analytics Indexes Check**:
- Queries `db.analytics.getIndexes()` (or relevant collection)
- Verifies required indexes exist (compound indexes for query patterns)
- "missing" if any required index absent
- "error" if check fails

**Error Responses**:
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Not an admin user
- `500 Internal Server Error`: Status check failure (should not happen - endpoint degrades gracefully)

---

## Shared Types

### BackendStatusDTO
```typescript
interface BackendStatusDTO {
  mongodb: "connected" | "disconnected" | "connecting" | "error";
  analyticsIndexes: "ensured" | "missing" | "error";
  api: "running" | "degraded";
  checkedAt: string;  // ISO 8601
}
```

---

## Frontend Integration Notes

- Poll this endpoint on page load and every 30 seconds
- Show status indicators with color coding:
  - Green: "connected", "ensured", "running"
  - Yellow: "connecting"
  - Red: "disconnected", "missing", "error", "degraded"
- Display `checkedAt` as "Last checked: X minutes ago"
- On error (network/401/500): show "Unable to load status" with retry button
- No caching - always fresh check

---

## Implementation Notes

- Endpoint should be lightweight (< 50ms response)
- MongoDB check: `mongoose.connection.readyState` (synchronous)
- Analytics indexes: async but fast (single `getIndexes` call)
- No external service calls
- Graceful degradation: if one check fails, return "error" for that field only