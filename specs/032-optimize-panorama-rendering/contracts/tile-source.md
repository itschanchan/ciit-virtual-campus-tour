# Contract: Tile Source Factory

**Feature**: 032-optimize-panorama-rendering
**Created**: 2026-11-28
**Spec**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Data Model**: [data-model.md](../data-model.md)

This contract defines the `createTileSource(sceneConfig)` factory function that produces a configured `Marzipano.ImageUrlSource` with format negotiation, concurrency tuning, and diagnostic logging.

---

## Module: `apps/frontend/src/lib/tileSourceFactory.js`

### Export

```javascript
/**
 * Creates a Marzipano ImageUrlSource with format negotiation and diagnostics.
 * @param {Object} sceneConfig - Scene configuration from catalog.json
 * @param {string} sceneConfig.id - Scene ID
 * @param {string} sceneConfig.tileUrlTemplate - Template with {z},{y},{x},{format} placeholders
 * @param {string[]} [sceneConfig.formatPriority=["avif","webp","jpg"]] - Format preference order
 * @param {number} [sceneConfig.concurrency=4] - Max simultaneous tile requests (benchmarked value)
 * @param {boolean} [sceneConfig.pinFirstLevel=false] - Keep level 0 in GPU memory
 * @returns {Marzipano.ImageUrlSource} Configured tile source
 */
export function createTileSource(sceneConfig) { ... }
```

---

## Inputs

| Input | Type | Source | Description |
|---|---|---|---|
| Scene config | object | `catalog.json` via `sceneConfig` param | Contains `tileUrlTemplate`, `formatPriority`, `concurrency`, `pinFirstLevel` |
| Browser format support | runtime | `canPlayType()` checks | Determines `selectedFormat` at factory init |

---

## Outputs

| Output | Type | Description |
|---|---|---|
| `ImageUrlSource` | Marzipano.ImageUrlSource | Ready to pass to `viewer.createScene()` |
| `selectedFormat` | string (attached to source) | The format chosen for this session (`"avif"`, `"webp"`, or `"jpg"`) |
| `formatFallbackCount` | number (attached to source) | Tracks fallback retries per tile (max 2) |

---

## Behavior

### 1. Format Selection (at factory call)

```javascript
function detectBestFormat(priority = ['avif', 'webp', 'jpg']) {
  const img = new Image();
  for (const fmt of priority) {
    const mime = fmt === 'jpg' ? 'image/jpeg' : `image/${fmt}`;
    if (img.canPlayType(mime) === 'probably' || img.canPlayType(mime) === 'maybe') {
      return fmt;
    }
  }
  return 'jpg'; // Ultimate fallback
}
```

- Runs once per scene source creation
- Logs: `tile.source.format.selected = { sceneId, format }`
- Result used for all tiles in that scene

### 2. URL Template Resolution

- Input template: `/panoramas/{sourceHash}/tile_{z}_{y}_{x}.{format}`
- Factory replaces `{format}` with `selectedFormat` → final template passed to `ImageUrlSource.fromString()`
- Other placeholders (`{z}`, `{y}`, `{x}`) handled by Marzipano

### 3. Concurrency Configuration

- Reads `sceneConfig.concurrency` (default 4)
- Passed to `ImageUrlSource.fromString(template, { concurrency })`
- Benchmarked value documented in implementation report

### 4. Format Fallback on Error

- Attach `textureError` listener to source's layer(s)
- On error for format `fmt` at index `i`:
  - If `i < formatPriority.length - 1` and `fallbackCount < 2`:
    - Retry same tile with `formatPriority[i + 1]`
    - Log: `tile.format.fallback = { sceneId, from: fmt, to: formatPriority[i + 1], url }`
  - Else: Log error, allow Marzipano's default missing-tile behavior

### 5. Diagnostic Events

Emit to console (dev) / telemetry (prod):

| Event | Payload |
|---|---|
| `tile.request.start` | `{ sceneId, format, url, timestamp }` |
| `tile.request.complete` | `{ sceneId, format, url, durationMs, size }` |
| `tile.request.error` | `{ sceneId, format, url, error, durationMs }` |
| `tile.format.fallback` | `{ sceneId, from, to, url }` |

---

## Error Handling

- **No supported format**: Falls back to `"jpg"` (always supported). Log warning.
- **Tile 404**: Marzipano handles via missing-tile fallback; log `tile.request.error`.
- **Decode failure**: Triggers format fallback (if not final format); else log error.
- **Network timeout**: Browser default; no custom timeout (Marzipano manages).

---

## Invariants

1. `selectedFormat` is always one of `formatPriority` (or `"jpg"`).
2. `concurrency` ≥ 1.
3. Max 2 format fallbacks per tile request.
4. Same `sceneConfig` → same `selectedFormat` (deterministic per session).
5. No side effects outside returned `ImageUrlSource`.

---

## Test Scenarios

| Scenario | Expected |
|---|---|
| Chrome (AVIF support) | `selectedFormat = "avif"`; tiles load as AVIF |
| Firefox (WebP, no AVIF) | `selectedFormat = "webp"`; tiles load as WebP |
| Safari 15 (WebP, no AVIF) | `selectedFormat = "webp"` |
| Legacy browser (JPEG only) | `selectedFormat = "jpg"` |
| AVIF tile decode error | Retry same tile as WebP; log fallback |
| WebP tile 404 | Retry as JPEG; log fallback |
| JPEG tile error | No fallback; log error; Marzipano shows missing tile |
| Concurrency = 6 | `ImageUrlSource` created with `{ concurrency: 6 }` |