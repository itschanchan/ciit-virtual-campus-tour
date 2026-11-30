# Phase 1 Data Model: Optimize Panorama Rendering

**Feature**: 032-optimize-panorama-rendering
**Created**: 2026-11-28
**Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md) | **Research**: [research.md](./research.md)

This feature has no traditional persisted entities. The "data model" describes the runtime state machines and configuration objects that drive the Marzipano viewer, tile source factory, and cache policy.

---

## Entity: Panorama Scene Configuration

Immutable configuration for a single campus location, loaded from `catalog.json` at app start.

| Field | Type | Description | Constraints |
|---|---|---|---|
| `id` | string | Unique scene identifier (e.g., `"main-entrance"`) | Must match catalog key; used for scene cache key |
| `name` | string | Human-readable name for UI | Non-empty |
| `sourceHash` | string | SHA-256 (12 chars) of source panorama file | Determines asset URL path: `/panoramas/{sourceHash}/` |
| `geometry` | object | Marzipano geometry config | See Geometry Config below |
| `previewUrl` | string | Low-res preview image URL | `/panoramas/{sourceHash}/preview.jpg` (format negotiated) |
| `tileUrlTemplate` | string | Template for tile URLs with format placeholder | `/panoramas/{sourceHash}/tile_{z}_{y}_{x}.{format}` |
| `initialView` | object | Initial yaw/pitch/fov | `{ yaw: number, pitch: number, fov: number }` |
| `hotspots` | array | Navigation hotspots | Preserved from existing catalog; unchanged |

### Geometry Config

| Field | Type | Description |
|---|---|---|
| `type` | string | `"cube"` or `"equirectangular"` |
| `tileSize` | number | Tile dimension in pixels (e.g., 512) |
| `levels` | array | Level configs from highest to lowest res |
| `levels[].width` | number | Level width in pixels |
| `levels[].height` | number | Level height in pixels |
| `levels[].tileSize` | number | Tile size for this level (may vary) |

---

## Entity: Tile Source Configuration

Runtime configuration for `Marzipano.ImageUrlSource`, produced by the tile source factory.

| Field | Type | Description | Constraints |
|---|---|---|---|
| `urlTemplate` | string | Tile URL with `{z}`, `{y}`, `{x}`, `{format}` placeholders | From scene `tileUrlTemplate` |
| `formatPriority` | string[] | Ordered format preference | `["avif", "webp", "jpg"]` |
| `selectedFormat` | string | Format chosen for this session | One of `formatPriority`; set at factory init |
| `concurrency` | number | Max simultaneous tile requests | Benchmarked value (4, 6, or 8); default 4 |
| `cubeMapPreviewUrl` | string \| null | Cube-map preview URL if geometry=cube | Format-negotiated preview URL |
| `pinFirstLevel` | boolean | Keep level 0 in GPU memory | Set after memory audit; default false |

### Format Selection State Machine

```text
INIT ──────────────────▶ DETECTING (check canPlayType)
  │                          │
  │                          ▼
  │                    SELECTED (avif|webp|jpg)
  │                          │
  │              fallback on textureError
  │                          │
  └──────────────────────────┘ (max 2 fallbacks)
```

---

## Entity: Viewer Instance State

Single `Marzipano.Viewer` instance lifecycle managed by the panorama viewer component.

| Field | Type | Description | Constraints |
|---|---|---|---|
| `viewer` | Marzipano.Viewer \| null | The viewer instance | Created once; destroyed on unmount |
| `currentSceneId` | string \| null | Active scene ID | Updated on scene switch |
| `sceneCache` | Map<string, Scene> | Created scenes keyed by scene ID | Max 5 entries; LRU eviction |
| `lifecyclePhase` | string | `"initializing" \| "ready" \| "switching" \| "destroyed"` | Tracks viewer state |
| `resizeObserver` | ResizeObserver \| null | Container resize handler | Connected when viewer ready |

### Viewer Lifecycle State Machine

```text
UNMOUNTED ──mount──▶ INITIALIZING ──viewer created──▶ READY
    ▲                                                │
    │                                                │ scene switch
    │                                                ▼
    │                                          SWITCHING
    │                                                │
    │                                      scene ready / error
    │                                                ▼
    └─────────────────────────────────────────── READY
    │
    └──unmount──▶ DESTROYED (viewer.destroy())
```

---

## Entity: Cache Policy Configuration

Mapping of URL patterns to `Cache-Control` headers, configured in Express static middleware.

| URL Pattern | Cache-Control Header | Rationale |
|---|---|---|
| `/panoramas/*` | `public, max-age=31536000, immutable` | Content-hashed URLs; immutable for 1 year |
| `/panoramas/*/preview.*` | `public, max-age=31536000, immutable` | Preview images also content-hashed |
| `/panoramas/*/metadata.json` | `public, max-age=31536000, immutable` | Metadata immutable with tiles |
| All other static assets | Existing project policy | Unchanged |

### Cache Behavior Invariants

1. **Immutable guarantee**: Files under `/panoramas/{sourceHash}/` never change. Same hash = same content.
2. **Automatic invalidation**: New source panorama → new hash → new URL → browser fetches fresh.
3. **No manual versioning**: Hash computed from source content; no version counters.
4. **Format stability**: All formats for a scene share the same `{sourceHash}` path; only extension differs.

---

## Entity: Diagnostic Event Log

Structured log entries for troubleshooting (development console; future telemetry).

| Field | Type | Description |
|---|---|---|
| `timestamp` | number | `Date.now()` |
| `event` | string | Event type (see Event Types) |
| `sceneId` | string \| null | Related scene |
| `format` | string \| null | Tile format (avif/webp/jpg) |
| `url` | string \| null | Requested URL |
| `durationMs` | number \| null | Elapsed time for operation |
| `error` | string \| null | Error message if failed |
| `metadata` | object \| null | Additional context |

### Event Types

| Event | When Emitted |
|---|---|
| `viewer.created` | Viewer instance created |
| `viewer.destroyed` | Viewer destroyed on unmount |
| `scene.created` | New Scene instance created |
| `scene.cached` | Scene retrieved from cache |
| `scene.switched` | `viewer.switchScene()` called |
| `scene.destroyed` | Scene evicted from cache |
| `tile.request.start` | Tile request initiated |
| `tile.request.complete` | Tile loaded successfully |
| `tile.request.error` | Tile load failed (network/decode) |
| `tile.format.fallback` | Retrying with next format |
| `preview.load.start` | Preview load initiated |
| `preview.load.complete` | Preview ready |
| `preview.load.error` | Preview failed |
| `render.complete` | Marzipano `renderComplete` |
| `view.change` | Throttled viewChange (yaw/pitch/fov) |
| `webgl.context.lost` | WebGL context lost |
| `webgl.context.restored` | WebGL context restored |
| `resize` | Container resize handled |

---

## Validation Rules

1. **Scene Config**: Every scene in `catalog.json` must have valid `sourceHash`, `geometry`, `tileUrlTemplate`, `previewUrl`.
2. **Tile Source**: `selectedFormat` must be one of `formatPriority`; `concurrency` ≥ 1.
3. **Viewer**: Only one viewer instance exists at a time; `sceneCache.size ≤ 5`.
4. **Cache Policy**: All `/panoramas/*` responses include `immutable` directive.
5. **Diagnostics**: Every tile request emits start + (complete|error); preview emits start + (complete|error).
6. **Format Fallback**: Max 2 fallbacks per tile (avif→webp→jpg); no infinite retry loops.
7. **Memory**: `pinFirstLevel` only true if level 0 tiles × size × 4 bytes < 50MB (configurable threshold).