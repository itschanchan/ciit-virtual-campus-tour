# Feature Specification: Optimize Panorama Rendering

**Feature Branch**: `032-optimize-panorama-rendering`

**Created**: 2026-11-28

**Status**: Draft

**Input**: User description: "The main purpose of this spec is to rendering the panoramic images smoothly. Diagnose and fix slow panorama loading/rendering and unintended color flashes or visual artifacts, while preserving the existing application architecture and tour behavior."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See a valid panorama preview quickly on first visit (Priority: P1)

A campus visitor opens the virtual tour and navigates to a campus location. The panorama shows a valid, correctly oriented preview within 2 seconds, even on a cold cache, so the visitor immediately recognizes the scene while higher-resolution tiles load in the background.

**Why this priority**: Slow first preview makes the tour feel broken; visitors may leave before content renders.

**Independent Test**: Open the tour in an incognito window (empty cache), navigate to any campus scene, and measure time from click to first valid preview. Confirm preview is correctly oriented, matches the scene identity, and has no color artifacts.

**Acceptance Scenarios**:

1. **Given** a visitor opens the tour with an empty browser cache, **When** they navigate to a campus scene, **Then** a valid preview appears within 2 seconds showing the correct scene content.
2. **Given** the preview is visible, **When** higher-resolution tiles load, **Then** the image sharpens progressively without color shifts, flashes, or blank patches.
3. **Given** the preview loads, **Then** it matches the final high-resolution content in orientation, color appearance, geometry, and scene identity.

---

### User Story 2 - Experience smooth repeat visits with warm cache (Priority: P1)

A visitor returns to a previously viewed campus scene. The panorama renders from browser cache without re-downloading tiles, reaching stable render faster than the first visit.

**Why this priority**: Repeat visits should feel instant; re-downloading wastes bandwidth and delays rendering.

**Independent Test**: Visit a scene, wait for full load, then navigate away and back. Measure time to stable render and verify zero tile downloads in Network panel (cache hits only).

**Acceptance Scenarios**:

1. **Given** a visitor has previously loaded a scene, **When** they revisit it, **Then** the browser serves tiles from HTTP cache (Cache-Control headers honored).
2. **Given** cached tiles are served, **Then** stable render time is measurably faster than cold-cache first visit.

---

### User Story 3 - Navigate between scenes without visual artifacts (Priority: P1)

A visitor switches between multiple campus scenes rapidly. Each transition shows the destination scene cleanly with no color flashes, blank areas, stale content from the previous scene, or overlapping tiles.

**Why this priority**: Scene transitions are core tour navigation; artifacts make the tour feel unreliable.

**Independent Test**: Switch repeatedly between 3-5 campus scenes. Observe each transition for color flashes, blank patches, wrong scene content, or duplicate viewers.

**Acceptance Scenarios**:

1. **Given** a visitor switches from Scene A to Scene B, **Then** Scene B appears with a valid preview and no visual artifacts from Scene A.
2. **Given** rapid scene switching, **Then** no duplicate Marzipano viewer instances are created; only one viewer exists at a time.
3. **Given** a scene transition completes, **Then** the previous scene is cleaned up per cache policy (not destroyed if likely to be revisited).

---

### User Story 4 - Pan and zoom smoothly while tiles load (Priority: P2)

A visitor pans, zooms, and rotates the panorama while higher-resolution tiles are still loading. The viewport remains responsive with no jank, dropped frames, or texture popping.

**Why this priority**: Interaction during load is common; poor responsiveness frustrates visitors.

**Independent Test**: Navigate to a scene, immediately pan/zoom rapidly while tiles load. Observe frame rate, texture transitions, and CPU/GPU usage.

**Acceptance Scenarios**:

1. **Given** tiles are loading in background, **When** the visitor pans or zooms, **Then** the viewport updates at 60fps (or device maximum) with no visible stutter.
2. **Given** zoom level changes, **Then** appropriate tile levels are requested without excessive concurrent requests or failed loads.

---

### User Story 5 - Load panoramas in best available image format (Priority: P2)

A visitor views the tour on any modern browser. Panorama tiles load in AVIF (if supported), falling back to WebP, then JPEG, with no decode failures or visual artifacts.

**Why this priority**: Modern formats reduce tile size by 30-50%, improving load times without quality loss.

**Independent Test**: Open tour in Chrome (AVIF), Firefox (WebP), Safari (WebP/JPEG). Verify correct format loads, no decode errors in console, tiles render correctly.

**Acceptance Scenarios**:

1. **Given** a browser supports AVIF, **Then** panorama tiles load in AVIF format.
2. **Given** a browser lacks AVIF but supports WebP, **Then** tiles load in WebP.
3. **Given** a browser supports neither, **Then** tiles load in JPEG (ultimate fallback).
4. **Given** format fallback occurs, **Then** no visual artifacts, color shifts, or missing tiles appear.

---

### Edge Cases

- Visitor opens tour on slow/throttled network (3G, offline simulation): preview still appears, graceful degradation.
- Visitor rapidly switches scenes during tile load: no memory leaks, no duplicate requests, cleanup works.
- Tile request fails (404, network error): error is logged/diagnosable, fallback tile or preview shown, no silent blank patches.
- Viewer container resizes (mobile rotation, desktop window resize): panorama reflows correctly, no distortion.
- Low-GPU-memory device (mobile): pinned levels and preloaded scenes respect memory limits.
- Reduced-motion preference: transitions respect preference, no forced animations.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST display a valid, correctly oriented panorama preview before high-resolution tiles finish loading, where the asset/source architecture supports previews.
- **FR-002**: Preview images and detail tiles MUST match in orientation, color appearance, geometry, and scene identity — no color shifts or content mismatches between preview and final render.
- **FR-003**: The system MUST eliminate unintended color flashes, incorrect previews, persistent blank patches, and missing visible tiles during normal loading and navigation.
- **FR-004**: The Marzipano viewer MUST be created once per viewer container lifetime and MUST NOT be recreated on React re-renders, route changes, or scene switches.
- **FR-005**: Scene switching MUST reuse the existing viewer instance and switch scenes through supported Marzipano APIs, not by destroying/recreating the viewer.
- **FR-006**: Scene and viewer cleanup MUST prevent memory leaks and duplicate event listeners when components unmount.
- **FR-007**: Tile request concurrency MUST be tuned based on measured performance (benchmarking values such as 4, 6, 8) rather than assumptions.
- **FR-008**: Panorama tiles MUST load in the best available format per browser (AVIF > WebP > JPEG) with graceful fallback and no decode failures.
- **FR-009**: The tile generation pipeline and URL templates MUST support adding new image formats without viewer code changes.
- **FR-010**: Static asset cache headers MUST be configured according to the actual URL versioning strategy (immutable for versioned URLs, revalidation for mutable URLs).
- **FR-011**: Tile URLs MUST remain stable across format variants (same path, different extension) so format negotiation does not bust cache.
- **FR-012**: Panorama loading failures (failed tile requests, decode errors, missing assets) MUST be diagnosable via console/network logs and MUST NOT leave misleading visual artifacts.
- **FR-013**: React re-renders triggered by Marzipano view updates (viewChange) MUST be minimized — high-frequency view state MUST NOT propagate to broad application state unless UI genuinely needs it.
- **FR-014**: Overlay rendering (CSS filters, shadows, animations, backdrop-filter) MUST NOT materially reduce frame rate during panning/zooming; profile before disabling effects.
- **FR-015**: The system MUST support cold-cache first visit, warm-cache repeat visit, and scene-switching scenarios with measurable performance targets.
- **FR-016**: The `pinFirstLevel` scene option MAY be evaluated as a fallback strategy only after confirming scene level structure and testing memory impact.
- **FR-017**: WebGL stage configuration (antialias, preserveDrawingBuffer, generateMipmaps) MUST use supported options for the installed Marzipano version; no undocumented options.
- **FR-018**: A bounded scene cache or nearby-scene preload strategy MAY be evaluated only if scene transitions are measurably slow after core fixes.

### Key Entities

- **Panorama Scene**: A campus location with associated equirectangular or cube-map geometry, multiresolution tiles, preview image, and metadata.
- **Tile**: A single image tile at a specific zoom level and coordinate, available in multiple formats (AVIF, WebP, JPEG).
- **Preview Image**: A low-resolution representation of the full panorama shown while high-resolution tiles load.
- **Marzipano Viewer**: The single WebGL-based viewer instance managing scenes, rendering, and interaction.
- **ImageUrlSource**: The Marzipano source configuration defining tile URL template, format selection, and concurrency.
- **Cache Policy**: HTTP Cache-Control headers applied to panorama assets based on URL versioning strategy.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: First valid preview appears within **2 seconds** on cold cache (median, representative scenes, desktop/mobile).
- **SC-002**: Stable render (all visible tiles at target resolution) completes within **5 seconds** on cold cache.
- **SC-003**: Warm-cache repeat visit stable render is **≥50% faster** than cold-cache first visit.
- **SC-004**: **Zero** unintended color flashes, blank patches, or incorrect previews observed across 20+ scene transitions in testing.
- **SC-005**: **Zero** duplicate Marzipano viewer instances created during normal navigation (verified via React DevTools / Marzipano viewer count).
- **SC-006**: Tile format distribution: **AVIF** in Chrome/Edge, **WebP** in Firefox/Safari, **JPEG** as fallback — verified via Network panel.
- **SC-007**: Format fallback produces **zero** decode errors, color shifts, or missing tiles in console logs.
- **SC-008**: Tile concurrency value selected based on **benchmark data** (not assumption); documented with measurements for 4, 6, 8.
- **SC-009**: Cache-Control headers use `public, max-age=31536000, immutable` for content-hashed URLs (`/panoramas/{sourceHash}/...`).
- **SC-010**: Scene transition completes (destination visible and interactive) within **1.5 seconds** on warm cache.
- **SC-011**: Panning/zooming during tile load maintains **≥55fps** on desktop, **≥30fps** on mobile (no jank from tile requests).
- **SC-012**: Memory usage stays within **reasonable bounds** for device class (no OOM, no excessive GPU memory from pinned levels/preload).
- **SC-013**: All 10 test scenarios in Section 9 pass on desktop, tablet, and mobile layouts.
- **SC-014**: Before/after measurements documented in implementation report with test conditions (device, network, scene).

---

## Clarifications

### Session 2026-11-28

- Q: What is the current panorama tile URL versioning strategy — are URLs versioned (e.g., `scene1-v2.jpg`), content-hashed, or overwritten in place? This determines the cache policy. → A: **Content-hashed (Option B, Path 1)**. Panorama tiles will use source-content-hashed URLs: `/panoramas/{sourceHash}/tile_{z}_{y}_{x}.jpg` where `sourceHash` is a SHA-256 hash (12 chars) of the source panorama file. This enables `Cache-Control: public, max-age=31536000, immutable`. Re-uploading the same source file produces the same hash (cache hit); different source produces new hash (automatic fresh fetch). The upload pipeline (planned) will compute the hash and write Marzipano export to the hashed directory.
- Q: What is the current `ImageUrlSource` concurrency setting in the codebase? The prompt recommends benchmarking 4/6/8 but we need the baseline. → A: **Default (4)**. No explicit `concurrency` option is currently set in `ImageUrlSource.fromString()`; Marzipano default of 4 applies. Section 5.1 audit will confirm; benchmarking starts from this baseline.
- Q: Should the format abstraction (AVIF/WebP/JPEG) be implemented in this feature, or is JPEG-only acceptable for MVP with format support as a follow-up? → A: **Progressive (Option C)**. Implement format detection + URL template placeholder + JPEG fallback in this feature. AVIF/WebP tile generation will be added to the pipeline independently when ready. Viewer code will be format-ready from day one; pipeline can add variants without viewer changes.

---

## Assumptions

- The Marzipano integration follows standard React patterns (viewer in ref, lifecycle in useEffect with cleanup).
- Panorama assets are currently JPEG; the generation pipeline can be extended to produce AVIF/WebP variants.
- Tile URL templates use a consistent naming pattern that can accommodate format placeholders.
- The hosting platform (Express static / public directory) allows setting Cache-Control headers.
- The existing test framework (Vitest + Supertest for backend, frontend tests deferred) can be extended for new lifecycle/cache logic.
- No CDN migration or infrastructure changes are required; optimization works within current hosting.
- Viewer container dimensions are stable before Marzipano initializes (existing constraint).
- Hotspot positions, navigation, scene data, and visual design remain unchanged.
- Performance targets are baseline-dependent; exact numbers will be refined after audit measurements.

---

## Implementation Priority

1. **Audit & diagnose** (Sections 5.1–5.4): Fix incorrect/stale assets, URL/geometry mismatches, viewer lifecycle issues.
2. **Core rendering fixes**: Preview behavior, color artifact root causes, duplicate viewer elimination.
3. **Tile loading optimization**: Concurrency tuning, `pinFirstLevel` evaluation, format factory implementation.
4. **Cache & delivery**: Cache-Control headers per URL strategy, HTTP/2 verification.
5. **React/overlay efficiency**: viewChange throttling, overlay profiling.
6. **Diagnostics & regression tests**: Measurement infrastructure, acceptance test automation.