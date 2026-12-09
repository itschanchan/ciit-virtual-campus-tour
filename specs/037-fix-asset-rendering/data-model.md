# Data Model: Fix Asset Rendering Errors

**Feature**: 037-fix-asset-rendering
**Date**: 2026-12-09

## Entities

### PanoramaScene

Represents a 360-degree panoramic view for a specific location/floor.

**Fields**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | Yes | Unique scene identifier (e.g., "9-ug---5", "13-4f---4") |
| name | string | Yes | Human-readable scene name (e.g., "Upperground Level") |
| floor | string | Yes | Floor identifier (e.g., "UG", "4F", "LG") |
| tileUrlTemplate | string | Yes | URL template for cube map tiles with {z}, {f}, {y}, {x}, {format} placeholders |
| previewUrl | string | Yes | URL for low-res preview image (equirectangular or cube map face) |
| initialViewParameters | object | Yes | Initial camera position {yaw, pitch, fov} |
| faceSize | number | Yes | Cube face size in pixels |
| levels | array | Yes | Array of level configurations for multi-resolution tiles |
| linkHotspots | array | No | Navigation hotspots to other scenes |
| infoHotspots | array | No | Informational hotspots with title/text |
| pinFirstLevel | boolean | No | Whether to pin first zoom level in memory |

**Validation Rules**:
- `id` must match deployed tile directory name under `/public/tiles/`
- `tileUrlTemplate` must use `/tiles/{id}/` format for Vercel static serving
- `previewUrl` must point to existing preview image in tile directory
- `levels` array must match actual tile pyramid structure on disk

**State Transitions**:
```
unloaded → loading → ready → error
                ↓
            (switch) → loading → ready
```

---

### NarrationEntry

Represents an audio narration with transcript for a floor or scene.

**Fields**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string | Yes | Unique narration identifier (e.g., "voice-1", "voice-3") |
| number | number | Yes | Display order number |
| floor | string | Yes | Floor identifier (e.g., "LG", "UG", "4F") |
| sceneId | string? | No | Specific scene ID this narration belongs to (null = floor default) |
| audioSrc | string | Yes | Absolute path to MP3 file (e.g., "/voice/Recording_1.mp3") |
| transcriptId | string | Yes | Transcript identifier for storage key |
| transcriptSrc | string | Yes | Absolute path to Markdown transcript (e.g., "/transcripts/Transcript_1.md") |

**Validation Rules**:
- `audioSrc` must point to existing file in `/public/voice/`
- `transcriptSrc` must point to existing file in `/public/transcripts/`
- `floor` must match a valid floor in the tour
- If `sceneId` provided, must match a valid PanoramaScene.id

**State Transitions** (playback):
```
idle → loading → playing ↔ paused
                    ↓
                  ended
                    ↓
                  error (if playback fails)
```

---

### TileSourceConfig

Configuration for Marzipano ImageUrlSource creation.

**Fields**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| sceneId | string | Yes | References PanoramaScene.id |
| tileUrlTemplate | string | Yes | Template with {format} placeholder for format negotiation |
| previewUrl | string? | No | Preview image template with {format} placeholder |
| formatPriority | array<string> | No | Preferred format order (default: ['jpg']) |
| concurrency | number | No | Max simultaneous tile requests (default: 4) |
| selectedFormat | string | Runtime | Format selected by detectBestFormat() |

**Validation Rules**:
- `tileUrlTemplate` must resolve to valid tile URLs for all zoom levels
- `formatPriority` only includes formats in FORMAT_MIME_TYPES (avif, webp, jpg)
- `selectedFormat` must be supported by browser (checked via canvas.toDataURL)

---

### DiagnosticEvent

Structured log entry for panorama rendering diagnostics (development only).

**Fields**:
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| timestamp | number | Yes | Unix milliseconds |
| event | string | Yes | Event type (e.g., 'tile.request.start', 'scene.created') |
| sceneId | string? | No | Associated scene |
| format | string? | No | Tile format (jpg, webp, avif) |
| url | string? | No | Tile or resource URL |
| durationMs | number? | No | Operation duration |
| size | number? | No | Response size in bytes |
| error | string? | No | Error message if failed |
| yaw/pitch/fov | number? | No | View parameters for view.change events |

**Note**: Only emitted when `import.meta.env.DEV === true`. Production builds should tree-shake all diagnostic code.

---

## Relationships

```
PanoramaScene (1) ──< (N) TileSourceConfig
    │
    ├──< (N) linkHotspots → PanoramaScene (target)
    └──< (N) infoHotspots

NarrationEntry (N) ──> (1) floor
NarrationEntry (1) ──< (N) sceneId (optional, references PanoramaScene)
```

---

## Catalog Data Sources

### catalog.json (locations + panoramas)
- Source of truth for PanoramaScene data
- Each location → one PanoramaScene (via catalogAdapter.js transformation)
- `panorama.tileUrlTemplate` and `previewUrl` MUST use `/tiles/{sceneId}/` format

### narrationCatalog.json
- Source of truth for NarrationEntry data
- `floorDefaults` maps floor → default narration id
- `entries` array contains all NarrationEntry records
- `audioSrc` and `transcriptSrc` MUST use absolute paths from root

### SCENE_CATALOG (catalogAdapter.js output)
- Runtime object: `Record<sceneId, SceneConfig>`
- SceneConfig includes all PanoramaScene fields + Marzipano-specific config
- Used by `usePanoramaViewer` hook for scene creation

---

## Asset Path Conventions

| Asset Type | Public Path | Catalog Reference |
|------------|-------------|-------------------|
| Panorama tiles | `/tiles/{sceneId}/{z}/{f}/{y}/{x}.jpg` | `tileUrlTemplate: "/tiles/{sceneId}/{z}/{f}/{y}/{x}.jpg"` |
| Preview image | `/tiles/{sceneId}/preview.jpg` | `previewUrl: "/tiles/{sceneId}/preview.jpg"` |
| Narration audio | `/voice/{filename}.mp3` | `audioSrc: "/voice/{filename}.mp3"` |
| Transcript | `/transcripts/{filename}.md` | `transcriptSrc: "/transcripts/{filename}.md"` |
| Vendor scripts | `/vendor/{script}.js` | `<script src="/vendor/marzipano.js">` |

---

## Validation Checklist (for implementation)

- [ ] All PanoramaScene.id values match directory names in `public/tiles/`
- [ ] All tileUrlTemplate paths resolve to existing tile files
- [ ] All previewUrl paths resolve to existing preview.jpg files
- [ ] All NarrationEntry.audioSrc paths resolve to existing MP3 files in `public/voice/`
- [ ] All NarrationEntry.transcriptSrc paths resolve to existing MD files in `public/transcripts/`
- [ ] formatPriority in TileSourceConfig only contains 'jpg' (current deployed format)
- [ ] No [DIAG] diagnostic code remains in production build
- [ ] onMouseWheel references removed from vendor Marzipano script