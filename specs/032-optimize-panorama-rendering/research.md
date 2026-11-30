# Phase 0 Research: Optimize Panorama Rendering

**Feature**: 032-optimize-panorama-rendering
**Created**: 2026-11-28
**Plan**: [plan.md](./plan.md) | **Spec**: [spec.md](./spec.md)

## Research Questions

1. **Viewer Lifecycle**: Where is `Marzipano.Viewer` created? Is it recreated on route/scene change? What is the cleanup path?
2. **Scene Management**: How are scenes created, stored, switched, and destroyed? Is there a scene cache?
3. **Preview Assets**: Do all scenes have valid `cubeMapPreviewUrl` or equirectangular preview? Are previews stale/mismatched?
4. **Tile Source Configuration**: How is `ImageUrlSource.fromString()` called? What is the URL template? Current `concurrency` value?
6. **Color Artifact Root Cause**: Compare preview vs. tile color/brightness/orientation. Check cube-face ordering, JPEG color profiles, CSS overlays.
7. **Asset Pipeline**: How are source panoramas converted to Marzipano tiles? What tool/script? Can it output AVIF/WebP and write to content-hashed paths?
8. **Cache Headers**: What `Cache-Control` headers does Express currently send for `/panoramas`? Supports `immutable`?
9. **Network Behavior**: Current tile request waterfall, protocol (HTTP/1.1 vs HTTP/2), cache hit/miss rates.
10. **React Integration**: Viewer container stability, resize handling, `viewChange` listener throttling, overlay profiling.
11. **Format Support**: Browser AVIF/WebP support detection strategy; URL template placeholder design.

---

## Decision 1: Single Stable Viewer Instance with Ref-Based Lifecycle

**Decision**: Create `Marzipano.Viewer` once in a `useRef` inside the panorama viewer component. Initialize in `useEffect` with empty dependency array. Cleanup in the effect's return function using `viewer.destroy()`. Scene switching uses `viewer.switchScene(scene)` — never recreate the viewer.

**Rationale**: The spec (FR-004, FR-005) requires the viewer to be created once per container lifetime. React re-renders, route changes, and scene switches must not trigger viewer recreation. The ref + effect pattern is the standard React approach for imperative third-party libraries. `viewer.destroy()` in cleanup prevents memory leaks and duplicate event listeners (FR-006).

**Alternatives considered**:
- Viewer in component state: causes re-renders on viewer mutations; anti-pattern for Marzipano.
- Viewer created per scene: violates FR-004, causes flash on switch, loses WebGL context.
- Context/provider for viewer: adds indirection; ref in component is simpler and sufficient.

**Evidence needed**: Audit `apps/frontend/src/components/PanoramaViewer.jsx` (or equivalent) for `new Marzipano.Viewer()` calls, `useEffect` dependencies, cleanup function.

---

## Decision 2: Scene Cache with Bounded Size and LRU Eviction

**Decision**: Maintain a `Map<sceneId, Scene>` cache in the viewer component. On scene switch, check cache first. Create new scene only if absent. Limit cache to 3-5 scenes (configurable). Evict LRU when limit exceeded using `viewer.destroyScene(scene)`. Do not destroy previous scene on every switch (FR-006, FR-018).

**Rationale**: The spec allows evaluating a bounded scene cache (FR-018) but forbids destroying scenes users are likely to revisit (FR-006). A small LRU cache balances memory (GPU texture limits) with fast revisits. 3-5 scenes covers typical navigation depth (current + adjacent).

**Alternatives considered**:
- No cache (destroy on switch): slow revisits, violates FR-006.
- Unbounded cache: GPU memory pressure on mobile, violates FR-012.
- Preload all scenes: excessive network/memory, violates Non-Goals.
- Preload adjacent only: requires knowing adjacency; LRU is simpler and covers same cases.

**Evidence needed**: Current scene creation/switching code; measure scene creation time vs. switch time.

---

## Decision 3: Preview Validation and `pinFirstLevel` Fallback

**Decision**: Audit all scenes for valid preview images matching final render in orientation/color/geometry. For cube-map sources, verify `cubeMapPreviewUrl` has correct 6-face order. Enable `pinFirstLevel: true` in `viewer.createScene()` options as fallback after confirming level structure and memory impact (FR-016). Do NOT call `scene.pinFirstLevel()` as a method.

**Rationale**: The spec (FR-001, FR-002) requires valid preview before HD tiles load. `pinFirstLevel` is a documented scene-creation option that keeps level 0 in GPU memory as last-resort fallback. This is cheaper than full-scene preload and works automatically. Must verify: level 0 tile count × size fits memory budget.

**Alternatives considered**:
- Custom preview loading logic: duplicates Marzipano's built-in preview support.
- Preload level 0 via `scene.load()`: not a documented API; unreliable.
- No fallback: blank patches on slow networks, violates FR-003.

**Evidence needed**: 
- Scene geometry type (cube vs equirectangular) from catalog/metadata
- Preview image dimensions, face order, color profile vs. level 0 tiles
- Level 0 tile count and estimated GPU memory (tiles × 4 bytes/pixel × 2 for mipmaps)

---

## Decision 4: Tile Concurrency Tuning via Benchmarking

**Decision**: Current `concurrency` is default 4 (per Q2 clarification). Benchmark values 4, 6, 8 on target devices/networks. Measure: first-preview time, stable-render time, failed requests, bandwidth, responsiveness. Select value based on data, not assumption (FR-007, SC-008).

**Rationale**: Marzipano's `ImageUrlSource` `concurrency` defaults to 4. Higher values can improve throughput on HTTP/2 but increase connection contention on HTTP/1.1. Must test actual host protocol and device constraints.

**Benchmark protocol**:
1. Cold cache, throttled 3G (Fast 3G preset), desktop Chrome
2. Warm cache, same conditions
3. Repeat on mobile device (or device toolbar)
4. Record: time to first preview, time to stable render, request count, failures, CPU/GPU
5. Select value with best median first-preview + stable-render without failures

**Alternatives considered**:
- Fixed at 4: safe but may leave performance on table.
- Fixed at 8: risks connection exhaustion on HTTP/1.1 hosts.
- Dynamic based on `navigator.connection`: adds complexity; benchmark is simpler and more reliable.

**Evidence needed**: Current `ImageUrlSource.fromString()` call site; host HTTP protocol; device test results.

---

## Decision 5: Color Artifact Root Cause — Asset Consistency First

**Decision**: Investigate in priority order:
1. Preview vs. tile color/brightness/orientation mismatch (most common cause)
2. Cube-face ordering in `cubeMapPreviewUrl` vs. tile generation
3. JPEG color profiles (sRGB vs. embedded) — strip profiles in pipeline
4. CSS overlays/filters on panorama container — remove or isolate
5. WebGL texture errors during rapid scene changes — add error boundaries
6. Stale scene reference during transition — verify `switchScene` atomicity

Do NOT add arbitrary color correction/tint removal unless profiling identifies it as root cause (spec 6.5).

**Rationale**: Color flashes are symptoms, not causes. The spec (6.5) mandates root-cause investigation before CSS/rendering changes. Preview/tile mismatch is the #1 cause in Marzipano projects. Cube-face order errors cause rotated/flipped flashes. JPEG profiles cause brightness shifts. CSS overlays show container background during texture gaps.

**Alternatives considered**:
- Force canvas clear on frame: hides symptom, doesn't fix asset bug.
- Fade overlay during load: hides symptom, violates Non-Goals ("Do not hide loading defects with... forced fade").
- Color correction shader: over-engineering; asset fix is correct.

**Evidence needed**: Side-by-side comparison of preview.jpg, level-0 tiles, level-N tiles for each scene; cube-face order verification; JPEG profile check (`exiftool` or `identify -verbose`).

---

## Decision 6: Format-Agnostic Tile Source Factory (Progressive)

**Decision**: Implement `createTileSource(sceneConfig)` factory in `apps/frontend/src/lib/tileSourceFactory.js` that:
1. Detects browser format support at runtime: AVIF → WebP → JPEG
2. Uses URL template: `/panoramas/{sourceHash}/tile_{z}_{y}_{x}.{format}`
3. Returns `Marzipano.ImageUrlSource.fromString(template, { concurrency })`
4. Falls back gracefully: if AVIF request fails, retry WebP, then JPEG
5. Logs format selection and any fallback events for diagnostics

Pipeline generates tiles in all formats to same directory. Viewer code unchanged when pipeline adds formats (FR-009, SC-006, SC-007).

**Rationale**: Per Q3 clarification (Progressive Option C), viewer must be format-ready now; pipeline adds formats later. Factory encapsulates format logic, keeping viewer clean. URL template with `{format}` placeholder enables cache stability across formats (FR-011). Runtime detection handles browser variance.

**Format detection**:
```javascript
// AVIF: 'image/avif' in new Image().canPlayType('image/avif')
// WebP: 'image/webp' in new Image().canPlayType('image/webp')
// JPEG: always supported
```

**Fallback strategy**: On `textureError` event, if format was AVIF/WebP, retry same tile with next format. Max 1 retry per tile per format. Log all fallbacks.

**Alternatives considered**:
- Server-side format negotiation (Accept header): requires backend changes; client-side is simpler for static hosting.
- `<picture>` element: Marzipano uses WebGL textures, not `<img>`; not applicable.
- Separate source per format: complex; single source with retry is cleaner.

**Evidence needed**: Browser support matrix for target devices; Marzipano `textureError` event availability.

---

## Decision 7: Content-Hashed URL Structure and Immutable Caching

**Decision**: Panorama tiles served at `/panoramas/{sourceHash}/` where `sourceHash` = first 12 chars of SHA-256(source panorama file). Express static middleware sets:
```
Cache-Control: public, max-age=31536000, immutable
```
for all files under `/panoramas/`. Re-uploading same source → same hash → cache hit. New source → new hash → automatic fresh fetch (FR-010, SC-009).

**Rationale**: Per Q1 clarification (Content-hashed Path 1). This provides true immutable caching without manual versioning. The upload pipeline computes hash, writes Marzipano export to `public/panoramas/{hash}/`. `catalog.json` maps scene IDs to hashes.

**Express config**:
```javascript
app.use('/panoramas', express.static('public/panoramas', {
  maxAge: '1y',
  immutable: true,
  etag: false // immutable makes etag unnecessary
}));
```

**Alternatives considered**:
- Versioned URLs (`v2/`, `v3/`): requires manual version bump; error-prone.
- `stale-while-revalidate`: for mutable URLs only; not needed here.
- No cache headers: defeats repeat-visit performance (SC-003).

**Evidence needed**: Current Express static middleware config; upload pipeline design; `catalog.json` structure.

---

## Decision 8: Diagnostics and Error Visibility

**Decision**: Add structured logging for:
- Viewer creation/destruction
- Scene create/switch/destroy
- Tile request start/complete/error (with format, URL, timing)
- Preview load start/complete/error
- `viewChange` throttle events
- WebGL context loss/restore
- Memory warnings (if available)

Log to console in development; send to telemetry in production (future). No silent failures (FR-012).

**Rationale**: Spec requires "panorama loading failures diagnosable instead of silently leaving an incomplete view" (FR-006, FR-012). Marzipano emits events (`textureStartLoad`, `textureLoad`, `textureError`, `networkError`, `renderComplete`) — attach listeners and log.

**Evidence needed**: Marzipano event API for installed version; current console output during load.

---

## Decision 9: React Integration — Throttle viewChange, Stable Container

**Decision**: 
- Viewer container: fixed aspect ratio via CSS (`aspect-ratio: 2/1` or similar), no layout shifts.
- `viewChange` listener: throttle to 50ms (or `requestAnimationFrame`) before updating any React state. Only update state if UI genuinely needs it (compass, hotspot positions) (FR-013).
- Overlay profiling: measure frame time with/without overlays. Only simplify if ≥5fps gain (FR-014).
- Resize: `viewer.resize()` on container resize (ResizeObserver).

**Rationale**: High-frequency `viewChange` → React state → re-renders is a known Marzipano/React performance killer. Throttling keeps viewer performant. Container stability prevents Marzipano reinitialization.

**Alternatives considered**:
- No throttle: simple but causes jank.
- Web Worker for view math: over-engineering; throttle is standard practice.
- CSS `contain: strict` on container: helps but not a substitute for stable layout.

**Evidence needed**: Current `viewChange` usage; overlay components; container CSS.

---

## Decision 10: Asset Pipeline Requirements for Multi-Format + Hashing

**Decision**: The tile generation pipeline (external to repo) must:
1. Accept source panorama (equirectangular or cube faces)
2. Compute SHA-256 hash of source file → `sourceHash` (12 chars)
3. Generate multiresolution tiles for each level/face
4. Output tiles in JPEG (baseline), WebP, AVIF to `public/panoramas/{sourceHash}/`
5. Naming: `tile_{z}_{y}_{x}.{jpg|webp|avif}`, `preview.{jpg|webp|avif}`
6. Generate `metadata.json` with geometry, levels, face order, tile size, hash
7. Update `catalog.json` mapping scene ID → `{ sourceHash, geometry, previewUrl, tileUrlTemplate }`

Pipeline changes are out of scope for this feature's implementation but documented here for the team.

**Rationale**: Viewer factory (Decision 6) expects this structure. Content hashing (Decision 7) requires deterministic hash from source. Multi-format (Decision 6) requires pipeline to generate variants.

**Alternatives considered**:
- Hash in viewer at runtime: impossible (need source file).
- Separate pipeline per format: inefficient; single pass with multiple encoders is standard.

**Evidence needed**: Current pipeline tool (Marzipano Tools? custom script?); input format; output structure.

---

## Resolved Unknowns

| Technical Context Unknown | Resolution |
|---|---|
| Viewer lifecycle pattern | Single instance via ref + useEffect (Decision 1) |
| Scene cache policy | Bounded LRU (3-5 scenes), no destroy on switch (Decision 2) |
| Preview validity & pinFirstLevel | Audit all scenes; enable pinFirstLevel after memory check (Decision 3) |
| Tile concurrency baseline | Default 4; benchmark 4/6/8 (Decision 4) |
| Color artifact root cause | Asset consistency audit first (Decision 5) |
| Format abstraction scope | Progressive: factory now, pipeline later (Decision 6) |
| URL versioning strategy | Content-hashed `/panoramas/{hash}/` with immutable cache (Decision 7) |
| Diagnostics requirements | Structured event logging for all lifecycle points (Decision 8) |
| React integration patterns | Throttle viewChange, stable container, profile overlays (Decision 9) |
| Pipeline requirements | Multi-format output to hashed paths, metadata.json, catalog.json (Decision 10) |

---

## Constitution Alignment

All five principles remain satisfied:
- **I. MERN Stack**: Uses existing React/Express/MongoDB; Marzipano optimization only.
- **II. MVC Separation**: Viewer logic in frontend; cache headers in backend static middleware.
- **III. Test-First**: Research identifies root causes; implementation adds failing tests for each fix (viewer lifecycle, format fallback, cache headers, color artifacts).
- **IV. Security**: No secrets; content hash from public assets; public cache headers.
- **V. Responsive/Accessible**: All fixes verified at 3 viewports; reduced-motion respected; no layout breaks.