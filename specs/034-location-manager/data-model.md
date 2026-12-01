# Data Model: Location Manager Admin Tool

**Feature**: 034-location-manager  
**Date**: 2026-12-01  

---

## Entities

### 1. Floor (Constant/Reference Data)

**Source**: Shared constants (`src/lib/floorConstants.js`) - not stored in database

| Field | Type | Description |
|-------|------|-------------|
| id | String | Unique identifier: "LG", "UG", "1F", "2F", "3F", "4F", "5F", "5M", "6F", "7F", "8F", "9F", "10F", "11F" |
| index | Number | Display order (0-12) |
| displayName | String | Human-readable name: "Lower ground", "Upper ground", "First Floor", etc. |
| defaultTranscriptFile | String? | Filename in `/public/transcripts/` (e.g., "CIIT_Glitch_Virtual_Campus_Transcript_1.md") or null |

**Floor Definitions** (13 total):

| index | id | displayName | defaultTranscriptFile |
|-------|-----|-------------|----------------------|
| 0 | LG | Lower ground | CIIT_Glitch_Virtual_Campus_Transcript_1.md |
| 1 | UG | Upper ground | CIIT_Glitch_Virtual_Campus_Transcript_3.md |
| 2 | 1F | First Floor | null |
| 3 | 2F | Second Floor | null |
| 4 | 3F | Third Floor | null |
| 5 | 4F | Fourth Floor | CIIT_Glitch_Virtual_Campus_Transcript_4.md |
| 6 | 5F | Fifth Floor | CIIT_Glitch_Virtual_Campus_Transcript_5.md |
| 7 | 5M | Fifth Floor Mezzanine | CIIT_Glitch_Virtual_Campus_Transcript_6.md |
| 8 | 6F | Sixth Floor | CIIT_Glitch_Virtual_Campus_Transcript_7.md |
| 9 | 7F | Seventh Floor | CIIT_Glitch_Virtual_Campus_Transcript_8.md |
| 10 | 8F | Eighth Floor | CIIT_Glitch_Virtual_Campus_Transcript_9.md |
| 11 | 9F | Ninth Floor | CIIT_Glitch_Virtual_Campus_Transcript_10.md |
| 12 | 10F | Tenth Floor | null |
| 13 | 11F | Eleventh Floor | null |

**Validation Rules**:
- `id` is unique and immutable
- `index` determines display order (0-12)
- `displayName` is the default name shown when no custom name exists
- `defaultTranscriptFile` maps to existing file in `/public/transcripts/`

---

### 2. FloorCustomization (MongoDB Collection: `floorcustomizations`)

Stores admin overrides for floor name and transcript.

```javascript
{
  _id: ObjectId,
  floorId: String,           // References Floor.id (e.g., "LG", "1F")
  customName: String?,       // Admin-defined display name (optional)
  customTranscript: String?, // Admin-defined transcript content (optional)
  updatedAt: Date,           // Last modification timestamp
  updatedBy: String          // Admin user ID or username
}
```

**Indexes**:
- Unique index on `floorId` (one customization per floor)

**Validation Rules**:
- `floorId` must match one of the 13 defined floor IDs
- `customName`: max 100 characters, trimmed
- `customTranscript`: max 50,000 characters (plain text)
- `updatedAt` auto-set on create/update
- `updatedBy` set from authenticated admin context

**State Transitions**:
- Document created on first Save for a floor
- Document updated on subsequent Saves
- Reset action: sets `customTranscript` to null (or deletes field)
- Name reset: sets `customName` to null

**Effective Name Resolution** (frontend/backend):
```
effectiveName = customization.customName ?? floorConstants.displayName
```

**Effective Transcript Resolution**:
```
if (customization.customTranscript !== undefined) {
  return customization.customTranscript; // Includes empty string
}
if (floor.defaultTranscriptFile) {
  return loadFromFilesystem(floor.defaultTranscriptFile);
}
return ""; // No default, no override
```

---

### 3. AdminAccount (Extends existing User model or separate collection)

**Option A**: Extend existing User model (from spec 022) with admin-specific fields
**Option B**: Separate `AdminAccount` collection linked to User

**Decision**: Option A - Extend existing User model (simpler, follows existing auth)

```javascript
// Existing User model fields (from spec 022):
{
  _id: ObjectId,
  username: String,        // Unique
  email: String,           // Unique
  passwordHash: String,    // bcrypt hash
  role: String,            // "admin" | "user"
  createdAt: Date,
  lastLoginAt: Date
}

// No new fields needed for this feature
// Settings updates modify: username, email, passwordHash
```

**Validation Rules** (for settings updates):
- `username`: 3-50 chars, alphanumeric + underscore, unique
- `email`: valid email format, unique
- `currentPassword`: required for any change, verified via bcrypt
- `newPassword`: min 8 chars, max 128 chars (if provided)

**State Transitions**:
- Username change: immediate effect, new JWT issued
- Email change: immediate effect, new JWT issued
- Password change: immediate effect, all existing sessions invalidated (or require re-login)

---

### 4. BackendStatus (Transient/Computed - No Storage)

Returned by `/api/admin/status` endpoint.

```javascript
{
  mongodb: "connected" | "disconnected" | "connecting",
  analyticsIndexes: "ensured" | "missing" | "error",
  api: "running" | "degraded",
  checkedAt: ISODateString
}
```

**Computation**:
- `mongodb`: `mongoose.connection.readyState` (1 = connected)
- `analyticsIndexes`: Check if required indexes exist on analytics collections
- `api`: Always "running" if endpoint responds
- `checkedAt`: `new Date().toISOString()`

---

## Relationships

```
Floor (constant) 1 --- 0..1 FloorCustomization (MongoDB)
                                   |
                                   | updatedBy
                                   v
                              AdminAccount (User)
```

- Each floor has at most one customization document
- Customizations track which admin made the change
- Admin account manages own credentials independently

---

## API Data Transfer Objects (DTOs)

### FloorDTO (Frontend ↔ Backend)
```javascript
{
  id: String,
  index: Number,
  displayName: String,           // Default from constants
  customName: String | null,     // From customization
  effectiveName: String,         // customName || displayName
  defaultTranscriptFile: String | null,
  customTranscript: String | null, // From customization
  effectiveTranscript: String,   // customTranscript || loaded default || ""
  hasDefaultTranscript: Boolean,
  hasCustomTranscript: Boolean,
  isDirty: Boolean               // Frontend-only: unsaved changes
}
```

### AdminSettingsDTO
```javascript
// Request (PUT /api/admin/settings)
{
  username?: String,
  email?: String,
  currentPassword: String,       // Required
  newPassword?: String
}

// Response
{
  user: {
    id: String,
    username: String,
    email: String,
    role: String
  },
  token: String                  // New JWT if username/email changed
}
```

### BackendStatusDTO
```javascript
{
  mongodb: "connected" | "disconnected" | "connecting",
  analyticsIndexes: "ensured" | "missing" | "error",
  api: "running" | "degraded",
  checkedAt: String
}
```

---

## Migration/Seed Considerations

- No migration needed for Floor (constants)
- FloorCustomization collection created on first use (auto-index)
- Existing admin user(s) from spec 022 work without changes
- Default transcripts remain in `/public/transcripts/` (no DB seed)