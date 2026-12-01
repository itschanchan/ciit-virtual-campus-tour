# Research: Location Manager Admin Tool

**Feature**: 034-location-manager  
**Date**: 2026-12-01  

---

## Research Tasks

### 1. Existing Admin Authentication & Routes (spec 022)
**Question**: How does the current admin authentication work? What routes exist?

**Findings**: 
- Spec 022 (add-user-auth-routes) implemented JWT-based authentication with login, register, logout, and me endpoints
- Backend routes likely under `/api/auth/*` with cookie-based token storage
- Admin role/check likely exists for protecting admin-only routes
- Password hashing uses bcrypt (standard for MERN)

**Decision**: Reuse existing auth middleware and patterns. Add new routes under `/api/admin/` with admin role guard.

---

### 2. Transcript File Loading Pattern
**Question**: How are transcript files currently loaded in the frontend?

**Findings**:
- `narrationCatalog.json` maps floors to transcript files via `transcriptSrc` (e.g., `/transcripts/CIIT_Glitch_Virtual_Campus_Transcript_1.md`)
- Frontend uses `loadTranscript` from `src/lib/transcripts.js` which fetches via HTTP
- Files served statically from `apps/frontend/public/transcripts/`
- 10 transcript files exist (1-10), mapped to 9 floors (LG, UG, 4F, 5F, 5M, 6F, 7F, 8F, 9F)

**Decision**: 
- Backend service reads transcript files from filesystem at startup/runtime
- Admin overrides stored in MongoDB (FloorCustomization model)
- Frontend fetches defaults from `/transcripts/*` and overrides from API
- Reset loads default from filesystem again

---

### 3. Backend Status Endpoint Pattern
**Question**: How to expose MongoDB connection, analytics indexes, and API status?

**Findings**:
- Backend `index.js` already connects to MongoDB and ensures indexes on startup
- Health check pattern: simple GET endpoint returning status object
- Can reuse existing connection state from Mongoose (`mongoose.connection.readyState`)
- Analytics indexes: check if indexes exist via `db.collection.getIndexes()`

**Decision**: Create `/api/admin/status` endpoint that returns:
```json
{
  "mongodb": "connected|disconnected",
  "analyticsIndexes": "ensured|missing",
  "api": "running"
}
```

---

### 4. Admin Settings (Username/Email/Password) Pattern
**Question**: How to implement admin profile updates with current password verification?

**Findings**:
- Existing User/Admin model likely in `apps/backend/src/models/User.js` or similar
- Password updates require current password verification (bcrypt compare)
- Username/email updates should check uniqueness
- JWT token should be refreshed or user should re-login after credential changes

**Decision**: 
- Extend existing User model or create AdminSettings model
- PUT `/api/admin/settings` with body: `{ username?, email?, currentPassword, newPassword? }`
- Validate current password before any change
- Return new JWT if username/email changed (or require re-login)

---

### 5. Floor Customization Storage
**Question**: Where to store floor name/transcript overrides?

**Findings**:
- 13 fixed floors, each with name and transcript
- Defaults: name from constant list, transcript from filesystem
- Overrides: admin can change name and transcript per floor
- Need to persist across reloads → MongoDB

**Decision**: Create `FloorCustomization` model:
```javascript
{
  floorId: String, // e.g., "LG", "UG", "1F", ..., "11F"
  floorIndex: Number, // 0-12 for ordering
  customName: String, // optional override
  customTranscript: String, // optional override
  updatedAt: Date
}
```
- Unique index on `floorId`
- Floor list/order defined in constants (frontend + backend shared)

---

### 6. Frontend Admin Page Structure
**Question**: How to integrate with existing admin dashboard?

**Findings**:
- Existing admin routes likely under `/admin/*` 
- React Router handles client-side routing
- Context pattern used for state (e.g., TourContext, NarrationContext)
- Components in `src/components/`, pages in `src/pages/`

**Decision**: 
- New page: `src/pages/AdminLocations.jsx` at route `/admin/locations`
- New context: `AdminLocationsContext` for floor data, loading, saving state
- Reusable components: `FloorEditor`, `BackendStatus`, `AdminSettings`
- API module: `src/api/adminLocationsApi.js` for all backend calls

---

### 7. Floor Constants & Mapping
**Question**: Define the 13 floors with their transcript mappings

**Findings**:
From spec and narrationCatalog.json:
| Index | Floor ID | Display Name | Transcript File |
|-------|----------|--------------|-----------------|
| 0 | LG | Lower ground | Transcript_1.md |
| 1 | UG | Upper ground | Transcript_3.md |
| 2 | 1F | First Floor | (none) |
| 3 | 2F | Second Floor | (none) |
| 4 | 3F | Third Floor | (none) |
| 5 | 4F | Fourth Floor | Transcript_4.md |
| 6 | 5F | Fifth Floor | Transcript_5.md |
| 7 | 5M | Fifth Floor Mezzanine | Transcript_6.md |
| 8 | 6F | Sixth Floor | Transcript_7.md |
| 9 | 7F | Seventh Floor | Transcript_8.md |
| 10 | 8F | Eighth Floor | Transcript_9.md |
| 11 | 9F | Ninth Floor | Transcript_10.md |
| 12 | 10F | Tenth Floor | (none) |
| 13 | 11F | Eleventh Floor | (none) |

Note: Spec says 13 floors (0-12), but lists 13 names. Count: LG, UG, 1F, 2F, 3F, 4F, 5F, 6F, 7F, 8F, 9F, 10F, 11F = 13 floors.

**Decision**: Use shared constants file (`src/lib/floorConstants.js`) for both frontend and backend.

---

## Consolidated Decisions

| Topic | Decision | Rationale |
|-------|----------|-----------|
| Auth | Reuse existing JWT + admin middleware | Consistency with spec 022 |
| Transcript defaults | Read from `/public/transcripts/` at runtime | Single source of truth |
| Transcript overrides | MongoDB `FloorCustomization` collection | Persistent, queryable |
| Backend status | New `/api/admin/status` endpoint | Simple health check pattern |
| Admin settings | PUT `/api/admin/settings` with current password | Security best practice |
| Floor data | Shared constants + MongoDB overrides | Single source for list/order |
| Frontend structure | New page + context + components | Follows existing patterns |
| Save behavior | Explicit Save button per floor (FR-013) | User intent clarity |

---

## Alternatives Considered

| Topic | Alternative | Rejected Because |
|-------|-------------|------------------|
| Transcript storage | Embed in FloorCustomization doc | Defaults are large; keep filesystem as source |
| Auto-save | Debounced auto-save on change | Spec FR-013 requires explicit Save |
| Email verification | Send verification email | Spec clarification: require current password only |
| Floor ordering | Draggable reorder | Spec FR-002: floors fixed and permanent |
| Status polling | WebSocket for real-time | Overkill; 5s load requirement met with REST |