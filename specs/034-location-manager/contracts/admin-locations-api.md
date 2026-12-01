# API Contract: Admin Locations

**Feature**: 034-location-manager  
**Version**: 1.0.0  
**Base Path**: `/api/admin/locations`

---

## Authentication

All endpoints require:
- Valid JWT in `Authorization: Bearer <token>` header OR httpOnly cookie
- Admin role (`req.user.role === 'admin'`)

---

## Endpoints

### GET /api/admin/locations

**Description**: Retrieve all 13 floors with their current customizations and effective values.

**Response**: `200 OK`
```json
{
  "floors": [
    {
      "id": "LG",
      "index": 0,
      "displayName": "Lower ground",
      "customName": "Custom Lobby Name",
      "effectiveName": "Custom Lobby Name",
      "defaultTranscriptFile": "CIIT_Glitch_Virtual_Campus_Transcript_1.md",
      "customTranscript": "Custom transcript content...",
      "effectiveTranscript": "Custom transcript content...",
      "hasDefaultTranscript": true,
      "hasCustomTranscript": true
    },
    {
      "id": "1F",
      "index": 2,
      "displayName": "First Floor",
      "customName": null,
      "effectiveName": "First Floor",
      "defaultTranscriptFile": null,
      "customTranscript": null,
      "effectiveTranscript": "",
      "hasDefaultTranscript": false,
      "hasCustomTranscript": false
    }
    // ... all 13 floors in index order
  ]
}
```

**Error Responses**:
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Not an admin user
- `500 Internal Server Error`: Database/FS read failure

---

### PUT /api/admin/locations/:floorId

**Description**: Update a single floor's custom name and/or transcript.

**Path Parameters**:
- `floorId`: One of the 13 valid floor IDs (LG, UG, 1F, 2F, 3F, 4F, 5F, 5M, 6F, 7F, 8F, 9F, 10F, 11F)

**Request Body**:
```json
{
  "customName": "New Floor Name",        // Optional, max 100 chars
  "customTranscript": "New transcript..." // Optional, max 50000 chars
}
```
At least one field must be provided.

**Response**: `200 OK`
```json
{
  "floor": {
    "id": "LG",
    "index": 0,
    "displayName": "Lower ground",
    "customName": "New Floor Name",
    "effectiveName": "New Floor Name",
    "defaultTranscriptFile": "CIIT_Glitch_Virtual_Campus_Transcript_1.md",
    "customTranscript": "New transcript...",
    "effectiveTranscript": "New transcript...",
    "hasDefaultTranscript": true,
    "hasCustomTranscript": true
  }
}
```

**Error Responses**:
- `400 Bad Request`: Invalid floorId, no fields provided, validation failed
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Not an admin user
- `404 Not Found`: Invalid floorId (not in the 13 defined)
- `500 Internal Server Error`: Database write failure

---

### POST /api/admin/locations/:floorId/reset

**Description**: Reset a floor's transcript to its default (clears custom transcript). Name is not affected.

**Path Parameters**:
- `floorId`: One of the 13 valid floor IDs

**Request Body**: Empty

**Response**: `200 OK`
```json
{
  "floor": {
    "id": "LG",
    "index": 0,
    "displayName": "Lower ground",
    "customName": "Custom Name",
    "effectiveName": "Custom Name",
    "defaultTranscriptFile": "CIIT_Glitch_Virtual_Campus_Transcript_1.md",
    "customTranscript": null,
    "effectiveTranscript": "Default transcript content from file...",
    "hasDefaultTranscript": true,
    "hasCustomTranscript": false
  }
}
```

**Error Responses**:
- `400 Bad Request`: Invalid floorId
- `401 Unauthorized`: Missing/invalid token
- `403 Forbidden`: Not an admin user
- `404 Not Found`: Invalid floorId or no default transcript exists
- `500 Internal Server Error`: Database/FS read failure

**Note**: For floors without a default transcript (1F, 2F, 3F, 10F, 11F), this clears the custom transcript resulting in empty effective transcript.

---

### GET /api/admin/locations/:floorId/transcript/default

**Description**: Fetch the default transcript content from filesystem for a specific floor.

**Path Parameters**:
- `floorId`: One of the 13 valid floor IDs

**Response**: `200 OK`
```json
{
  "floorId": "LG",
  "transcript": "Full transcript content from file...",
  "sourceFile": "CIIT_Glitch_Virtual_Campus_Transcript_1.md"
}
```

**Error Responses**:
- `404 Not Found`: Floor has no default transcript file
- `500 Internal Server Error`: File read failure

---

## Shared Types

### FloorDTO
```typescript
interface FloorDTO {
  id: string;
  index: number;
  displayName: string;
  customName: string | null;
  effectiveName: string;
  defaultTranscriptFile: string | null;
  customTranscript: string | null;
  effectiveTranscript: string;
  hasDefaultTranscript: boolean;
  hasCustomTranscript: boolean;
}
```

### Validation Rules

| Field | Rules |
|-------|-------|
| floorId | Must match one of 13 predefined IDs |
| customName | Optional, 1-100 chars, trimmed |
| customTranscript | Optional, 0-50000 chars |

---

## Rate Limiting

- Standard API rate limits apply (e.g., 100 req/min per IP)
- No special limits for admin endpoints

---

## Caching

- `GET /api/admin/locations`: No cache (admin data must be fresh)
- `GET /api/admin/locations/:floorId/transcript/default`: Cache-Control: public, max-age=3600 (transcript files rarely change)