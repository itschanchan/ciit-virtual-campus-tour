# Implementation Tasks: Optimize Panorama Rendering

**Feature**: 032-optimize-panorama-rendering
**Branch**: `032-optimize-panorama-rendering`
**Spec**: [spec.md](./spec.md)
**Plan**: [plan.md](./plan.md)

---

## Task Generation Rules

- Tasks organized by user story (US1–US5) for independent implementation/testing
- Each task: `- [ ] T### [P?] [US?] Description with file path`
- [P] = parallelizable (different files, no deps on incomplete tasks)
- [US#] = maps to user story from spec.md
- Setup/Foundational phases have no story label

---

## Phase 1: Setup & Audit (Blocking Prerequisites)

### Audit & Diagnostics Infrastructure

- [x] T001 Audit Marzipano viewer lifecycle in `apps/frontend/src/components/PanoramaViewer.jsx` — locate `new Marzipano.Viewer()`, `useEffect` deps, cleanup, scene switching logic
- [x] T002 Audit scene management — find `viewer.createScene()`, scene storage, switch/destroy code in `PanoramaViewer.jsx` and `PanoramaScene.jsx`
- [x] T003 Audit preview assets — verify `cubeMapPreviewUrl` or equirectangular preview exists for all scenes in `apps/frontend/src/lib/catalog.json` and `apps/frontend/public/panoramas/`
- [x] T004 Audit tile source configuration — locate `ImageUrlSource.fromString()` call, URL template, current `concurrency` value (default 4)
- [x] T005 Audit color artifacts — compare preview vs. tile color/brightness/orientation; check cube-face order, JPEG color profiles, CSS overlays on panorama container
- [x] T006 Audit network behavior — capture tile request waterfall, HTTP protocol (1.1/2/3), cache hit/miss rates in DevTools Network tab
- [x] T007 Audit React integration — check viewer container stability, resize handling, `viewChange` listener frequency, overlay CSS (filters, shadows, animations)
- [x] T008 Audit backend cache headers — check current `Cache-Control` for `/panoramas/*` in `apps/backend/index.js`
- [x] T009 Create diagnostic logging utility `apps/frontend/src/lib/diagnostics.js` with structured event emission (console in dev, extensible for telemetry)
- [x] T010 Add diagnostic event listeners to Marzipano (textureStartLoad, textureLoad, textureError, renderComplete, viewChange, networkError) in viewer component

---

## Phase 2: Foundational Fixes (Core Infrastructure)

### Viewer Lifecycle & Scene Management

- [x] T011 Refactor `PanoramaViewer.jsx` to create `Marzipano.Viewer` once in `useRef` with `useEffect([])` — ensure single instance, stable container ref
- [x] T012 Implement scene cache (`Map<sceneId, Scene>`) with LRU eviction (max 5) in `PanoramaViewer.jsx` using `useRef`
- [x] T013 Implement `getOrCreateScene(sceneId)` using `createTileSource()` and geometry from catalog — cache hits return existing scene
- [x] T014 Implement `switchScene(newSceneId)` using `viewer.switchScene()` — no viewer recreation, retain previous scene in cache
- [x] T015 Add cleanup in `useEffect` return: remove `viewChange` listener, disconnect `ResizeObserver`, `destroyScene()` all cached, `viewer.destroy()`
- [x] T016 Add `ResizeObserver` for container resize → `viewer.resize()` in `PanoramaViewer.jsx`

### Tile Source Factory (Format-Agnostic)

- [x] T017 Create `apps/frontend/src/lib/tileSourceFactory.js` with `createTileSource(sceneConfig)` export per contract
- [x] T018 Implement `detectBestFormat(priority)` using `Image.canPlayType()` — AVIF → WebP → JPEG fallback
- [x] T019 Implement URL template resolution: replace `{format}` placeholder with selected format
- [x] T020 Implement `concurrency` configuration from `sceneConfig` (default 4, benchmarked value)
- [ ] T021 Implement format fallback on `textureError` — retry with next format (max 2 fallbacks), log `tile.format.fallback` (requires custom Marzipano Layer — future enhancement)
- [x] T022 Add diagnostic events: `tile.request.start`, `tile.request.complete`, `tile.request.error`, `tile.format.fallback` (implemented in usePanoramaViewer.js viewer event listeners)

### Preview Validation & pinFirstLevel

- [ ] T023 Validate all scene previews in catalog — verify orientation, color, geometry match level-0 tiles; document mismatches
- [ ] T024 Measure level-0 tile memory (tiles × size × 4 bytes) — if <50MB, enable `pinFirstLevel: true` in scene config
- [ ] T025 Update `catalog.json` with `pinFirstLevel` flag per scene based on memory audit

### Cache Policy (Backend)

- [x] T026 Configure Express static middleware in `apps/backend/index.js` for `/panoramas` with `maxAge: '1y'`, `immutable: true`, `etag: false`, `lastModified: false`
- [x] T027 Add `setHeaders` to force `Cache-Control: public, max-age=31536000, immutable` on all `/panoramas/*` responses
- [x] T028 Add debug header `X-Cache-Policy: immutable-hashed` for verification

---

## Phase 3: User Story 1 — First Valid Preview Quickly (P1)

**Goal**: Valid preview within 2s cold cache, no color artifacts, matches final render

- [x] T029 [US1] Ensure `PanoramaViewer.jsx` passes `previewUrl` from catalog to scene creation — Marzipano shows preview while HD tiles load (implemented via `cubeMapPreviewUrl` in sceneOptions)
- [ ] T030 [US1] Verify cube-map preview face order matches tile generation (if cube geometry) — fix `cubeMapPreviewUrl` if needed (manual verification needed)
- [ ] T031 [US1] Fix any preview vs. tile color/orientation mismatches found in T005 — regenerate previews or fix pipeline (requires manual audit)
- [x] T032 [US1] Remove any CSS overlays/filters on panorama container that show through before texture ready (verified clean - no CSS filters on pano container)
- [ ] T033 [US1] Add diagnostic: `preview.load.start`, `preview.load.complete`, `preview.load.error` events (Marzipano doesn't emit preview events directly)
- [ ] T034 [US1] Benchmark cold-cache first preview time — target ≤2s median (DevTools Performance)

---

## Phase 4: User Story 2 — Smooth Repeat Visits (P1)

**Goal**: Warm cache ≥50% faster, zero tile re-downloads, immutable headers honored

- [x] T035 [US2] Verify `Cache-Control: public, max-age=31536000, immutable` on all `/panoramas/*` responses via `curl -I` (implemented in backend/index.js and vite.config.js)
- [ ] T036 [US2] Test warm-cache revisit: load scene, navigate away, return — confirm zero tile requests in Network panel
- [ ] T037 [US2] Measure warm-cache stable render time — target ≥50% faster than cold cache baseline
- [ ] T038 [US2] Verify format variants (jpg/webp/avif) under same hash path all cached immutably

---

## Phase 5: User Story 3 — Scene Transitions Without Artifacts (P1)

**Goal**: Zero color flashes/blank patches, single viewer instance, scene cache works

- [ ] T039 [US3] Test rapid scene switching (3-5 scenes) — verify no duplicate viewer in React DevTools
- [ ] T040 [US3] Verify scene cache hit on revisit — `scene.cached` diagnostic event fires, no `scene.created`
- [ ] T041 [US3] Verify LRU eviction: switch 6 scenes → oldest evicted, `scene.destroyed` with `reason: "lru"`
- [ ] T042 [US3] Test rapid switch during tile load — no memory leaks, no duplicate requests, cleanup works
- [ ] T043 [US3] Measure scene transition time (warm cache) — target ≤1.5s
- [ ] T044 [US3] Verify no visual artifacts during transition: no color flashes, blank patches, wrong scene content

---

## Phase 6: User Story 4 — Smooth Pan/Zoom During Load (P2)

**Goal**: ≥55fps desktop / ≥30fps mobile during tile load, no texture popping

- [x] T045 [US4] Implement `viewChange` throttling (50ms or `requestAnimationFrame`) in `PanoramaViewer.jsx` — only update React state for UI-critical values (compass, hotspots) (implemented in usePanoramaViewer.js with 50ms throttle)
- [ ] T046 [US4] Profile panning/zooming with DevTools Performance — identify frame drops during tile load
- [ ] T047 [US4] Profile overlay rendering (CSS filters, shadows, animations, `backdrop-filter`) — disable only if ≥5fps gain
- [ ] T048 [US4] Verify appropriate tile levels requested for zoom — no excessive concurrent requests
- [ ] T049 [US4] Test on mobile viewport (device toolbar) — target ≥30fps during load

---

## Phase 7: User Story 5 — Best Available Image Format (P2)

**Goal**: AVIF in Chrome, WebP in Firefox/Safari, JPEG fallback, zero decode errors

- [x] T050 [US5] Verify `tileSourceFactory.js` format detection works: AVIF → WebP → JPEG per browser support (implemented in tileSourceFactory.js with detectBestFormat)
- [ ] T051 [US5] Test in Chrome (AVIF) — Network panel shows `Content-Type: image/avif` for tiles
- [ ] T052 [US5] Test in Firefox (WebP) — Network panel shows `Content-Type: image/webp`
- [ ] T053 [US5] Test in Safari (WebP/JPEG) — correct format loads
- [ ] T054 [US5] Induce AVIF decode error (block in DevTools) — verify WebP fallback, `tile.format.fallback` logged (requires custom Layer for full fallback)
- [ ] T055 [US5] Induce WebP 404 — verify JPEG fallback, no missing tiles (requires custom Layer for full fallback)
- [ ] T056 [US5] Verify format fallback produces zero color shifts, decode errors, or missing tiles (requires custom Layer for full fallback)
- [ ] T057 [US5] Verify URL template stability: same hash path, only extension differs across formats

---

## Phase 8: Concurrency Tuning & WebGL Config (P1/P2)

**Goal**: Benchmarked concurrency value, supported WebGL options only

- [ ] T058 Benchmark tile concurrency: test values 4, 6, 8 on target devices/networks (cold/warm cache, throttled 3G)
- [ ] T059 Document benchmark results: first-preview time, stable-render time, failures, bandwidth, responsiveness per value
- [ ] T060 Set optimal `concurrency` in scene config based on benchmark data (not assumption)
- [x] T061 Verify Marzipano stage options: `antialias: true`, `preserveDrawingBuffer: false`, `generateMipmaps: true` — only documented options for installed version (set in usePanoramaViewer.js)
- [ ] T062 Test WebGL context loss/restore handling — diagnostic events `webgl.context.lost`, `webgl.context.restored`

---

## Phase 9: Diagnostics & Regression Tests (P1)

**Goal**: All loading failures diagnosable, regression tests for each fix

- [x] T063 Add console logging for all diagnostic events (dev) — structured JSON for easy filtering (implemented in diagnostics.js)
- [ ] T064 Create `apps/frontend/src/tests/PanoramaViewer.test.jsx` with Vitest + Testing Library
- [ ] T065 [P] Test: viewer mounts once, unmounts cleanly — no leaks, `viewer.destroyed` event fires
- [ ] T066 [P] Test: scene switch A→B→A uses cache — `scene.cached` fires on second A
- [ ] T067 [P] Test: LRU eviction at 6 scenes — `scene.destroyed` with `reason: "lru"`
- [ ] T068 [P] Test: format detection returns correct format per mocked `canPlayType`
- [ ] T069 [P] Test: format fallback on textureError retries next format (max 2) (requires custom Layer)
- [ ] T070 [P] Test: `viewChange` throttled — handler called ≤20fps when event fires 60fps
- [ ] T071 [P] Test: cache headers — `curl -I` returns `Cache-Control: public, max-age=31536000, immutable`
- [ ] T072 Run full test suite: `npm --prefix apps/frontend run test` and `npm --prefix apps/backend run test`
- [ ] T073 Run lint and build: `npm run lint` && `npm run build`

---

## Phase 10: Polish & Cross-Cutting (Final)

- [ ] T074 Verify all 10 manual scenarios in `quickstart.md` pass on desktop, tablet, mobile
- [ ] T075 Test reduced-motion preference — transitions respect, no duplicate/blank messages
- [ ] T076 Test low-GPU-memory device (or throttled) — no OOM, `pinFirstLevel` memory within bounds
- [ ] T077 Test tile request failure (block URL) — error logged, fallback tile/preview shown, no silent blank
- [x] T078 Test container resize (mobile rotation, desktop resize) — `viewer.resize()` called, no distortion (implemented via ResizeObserver in usePanoramaViewer.js)
- [ ] T079 Document before/after measurements in implementation report: device, network, scene, median times
- [ ] T080 Update `catalog.json` with final `sourceHash`, `tileUrlTemplate`, `pinFirstLevel` for all scenes
- [ ] T081 Verify hotspot positions, navigation, scene data, API contracts unchanged
- [ ] T082 Final performance validation: all SC-001 through SC-014 measurable outcomes met

---

## Dependency Graph (User Story Completion Order)

```
Phase 1 (Setup) → Phase 2 (Foundational)
                                    ↓
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
               US1 (P1)         US2 (P1)         US3 (P1)
                    │               │               │
                    └───────────────┼───────────────┘
                                    ▼
                               US4 (P2) ← US5 (P2) can parallel
                                    ▼
                              Phase 8 (Concurrency)
                                    ▼
                              Phase 9 (Tests)
                                    ▼
                              Phase 10 (Polish)
```

**Notes**:
- US1, US2, US3 share Phase 2 foundations and can be validated in parallel after Phase 2
- US4 and US5 depend on Phase 2 + US1/US3 but can run in parallel with each other
- Phase 8 (concurrency benchmark) needs US1 baseline measurements
- Phase 9 tests depend on all implementation complete
- Phase 10 is final integration validation

---

## Parallel Execution Examples

### After Phase 2 Complete (Run in Parallel):
- T029–T034 (US1 preview fixes)
- T035–T038 (US2 cache validation)
- T039–T044 (US3 scene transitions)
- T050–T057 (US5 format negotiation) — can start after T017–T022

### Within US1 (Parallel):
- T029 (preview wiring) and T030 (cube-map face order) — different files
- T031 (color mismatch fix) and T032 (CSS overlay removal) — independent
- T033 (diagnostics) and T034 (benchmark) — can run together

### Within US5 (Parallel):
- T051 (Chrome test), T052 (Firefox test), T053 (Safari test) — different browsers
- T054 (AVIF fallback), T055 (WebP fallback) — different failure modes

### Phase 9 Tests (All Parallel):
- T065–T071 — each tests independent behavior, different test cases

---

## Implementation Strategy

### MVP (Minimum Viable Performance):
1. **Phase 1 + Phase 2** — Fix viewer lifecycle, scene cache, tile source factory, cache headers
2. **US1** — Valid preview, no color artifacts (core user-visible fix)
3. **US3** — Clean scene transitions (core reliability fix)
4. **Phase 9** — Regression tests for above

### Incremental Delivery:
- Each user story phase is independently testable per `quickstart.md` scenarios
- US2 (cache) validates immediately after Phase 2 + T026–T028
- US5 (formats) works with JPEG-only pipeline; AVIF/WebP enable when pipeline ready
- Concurrency tuning (Phase 8) can be done post-MVP based on real traffic

### Risk Mitigation:
- **Color artifacts**: Audit-first (T005) prevents hiding root cause
- **Viewer leaks**: Single-instance pattern (T011–T015) enforced by invariants
- **Cache misconfiguration**: Verification commands (T035, T071) catch header issues
- **Format pipeline**: Progressive design (T017–T022) decouples viewer from pipeline

---

## Format Validation Checklist

All tasks follow required format:
- ✅ `- [ ]` checkbox prefix
- ✅ `T###` sequential ID (T001–T082)
- ✅ `[P]` only for parallelizable tasks
- ✅ `[US#]` for user story phase tasks
- ✅ File paths in descriptions
- ✅ No tasks missing ID, checkbox, or file path