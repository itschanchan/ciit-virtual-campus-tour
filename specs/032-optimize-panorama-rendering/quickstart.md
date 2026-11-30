# Quickstart Validation: Optimize Panorama Rendering

**Feature**: 032-optimize-panorama-rendering
**Created**: 2026-11-28
**Spec**: [spec.md](./spec.md) | **Plan**: [plan.md](./plan.md) | **Contracts**: [contracts/](./contracts/)

Use this guide to prove the panorama rendering optimizations work end-to-end.

---

## Prerequisites

- Repository checked out at `F:\web-projects\ciit-virtual-campus-tour`
- Node.js LTS and npm installed
- Dependencies installed from repository root:

```powershell
npm install
npm run setup
```

- Backend environment configured: `apps/backend/.env` with `MONGODB_URI`, `MONGODB_NAME`, `JWT_SECRET`
- Panorama assets generated and placed in `apps/frontend/public/panoramas/{hash}/` (per pipeline)

---

## Automated Validation

### 1. Run Backend Tests

```powershell
npm --prefix apps/backend run test
```

Expected: All existing tests pass; no new failures.

### 2. Run Frontend Tests (when implemented)

```powershell
npm --prefix apps/frontend run test
```

Expected: New PanoramaViewer tests pass (lifecycle, format fallback, cache headers).

### 3. Lint and Build

```powershell
npm run lint
npm run build
```

Expected: ESLint reports no errors; production build succeeds.

---

## Manual Validation

Start the full application:

```powershell
npm run dev
```

Open the tour in a browser (default: `http://localhost:5173` or configured port). Complete welcome/instructions screens if shown.

---

### Scenario A — First Valid Preview (Cold Cache)

**Target**: SC-001 (≤2s), SC-002 (≤5s stable render)

1. Open browser in **Incognito/Private mode** (empty cache)
2. Navigate to the virtual tour
3. Select any campus scene from the floor list
4. Measure with DevTools Performance tab:
   - Time from scene selection to first valid preview visible
   - Time to stable render (all visible tiles at target resolution)

**Expected**:
- ✅ First valid preview appears within **2 seconds** (median)
- ✅ Preview is correctly oriented, matches scene identity
- ✅ No color flashes, blank patches, or incorrect previews during load
- ✅ Stable render completes within **5 seconds**
- ✅ Preview matches final render in orientation, color, geometry

---

### Scenario B — Warm Cache Repeat Visit

**Target**: SC-003 (≥50% faster than cold cache)

1. After Scenario A completes, **stay in same tab** (warm cache)
2. Navigate to a different scene
3. Navigate back to the first scene
4. Measure time to stable render

**Expected**:
- ✅ **Zero tile downloads** in Network panel (all `(from disk cache)` or `(from memory cache)`)
- ✅ Stable render time **≥50% faster** than cold cache measurement
- ✅ No visual artifacts on revisit

---

### Scenario C — Scene Transitions Without Artifacts

**Target**: SC-004 (zero artifacts), SC-010 (≤1.5s transition)

1. With warm cache, rapidly switch between 3-5 campus scenes
2. Observe each transition closely
3. Measure transition time (selection → destination interactive)

**Expected**:
- ✅ **Zero** color flashes, blank patches, wrong scene content
- ✅ Each transition completes within **1.5 seconds**
- ✅ No duplicate viewer instances (verify in React DevTools: 1 `Marzipano.Viewer`)
- ✅ Previous scene retained in cache (fast re-switch)

---

### Scenario D — Panning/Zooming During Tile Load

**Target**: SC-011 (≥55fps desktop, ≥30fps mobile)

1. Incognito mode → select a scene
2. **Immediately** pan/zoom rapidly while tiles load
3. Open DevTools Performance → record during interaction
4. Check frame rate, GPU memory

**Expected**:
- ✅ Viewport updates at **≥55fps** (desktop) / **≥30fps** (mobile)
- ✅ No jank, stutter, or texture popping
- ✅ Appropriate tile levels requested for zoom level
- ✅ GPU memory within reasonable bounds (no OOM)

---

### Scenario E — Format Negotiation (AVIF → WebP → JPEG)

**Target**: SC-006, SC-007

Test in multiple browsers:

| Browser | Expected Format | Verification |
|---|---|---|
| Chrome 110+ | AVIF | Network panel: tile responses `Content-Type: image/avif` |
| Firefox 100+ | WebP | Network panel: `Content-Type: image/webp` |
| Safari 16+ | WebP | Network panel: `Content-Type: image/webp` |
| Safari <16 / Legacy | JPEG | Network panel: `Content-Type: image/jpeg` |

**Verification Steps**:
1. Open tour in each browser
2. Load a scene
3. Check Network panel → filter "Img" → inspect tile responses
4. Check Console for format selection log: `tile.source.format.selected`
5. Induce format error (optional): block AVIF in Chrome devtools → verify WebP fallback

**Expected**:
- ✅ Correct format loads per browser support
- ✅ **Zero** decode errors in Console
- ✅ **Zero** color shifts or missing tiles during fallback
- ✅ Fallback logged: `tile.format.fallback` (if triggered)

---

### Scenario F — Cache Headers Verification

**Target**: SC-009

1. Open DevTools → Network tab
2. Load a scene (warm cache)
3. Click any tile request → Headers tab
4. Verify `Cache-Control` header

**Expected**:
```
Cache-Control: public, max-age=31536000, immutable
```
- ✅ `immutable` directive present
- ✅ `max-age=31536000` (1 year)
- ✅ No `ETag`, `Last-Modified`, `must-revalidate`, `stale-while-revalidate`

**Command-line verification**:
```powershell
curl -I http://localhost:3001/panoramas/{hash}/tile_0_0_0.jpg
```

---

### Scenario G — Loading Failure Diagnostics

**Target**: FR-012 (diagnosable failures)

1. **Simulate failed tile**: In Network tab, right-click a tile URL → "Block request URL"
2. Reload scene
3. Observe Console and visual result

**Expected**:
- ✅ Console logs `tile.request.error` with URL and error details
- ✅ Fallback tile or preview shown (no silent blank patch)
- ✅ Marzipano's missing-tile behavior visible (lower-res tile stretched)
- ✅ No crash or unhandled exception

---

### Scenario H — Responsive Layouts

**Target**: All scenarios at 3 viewports

Test Scenarios A–G at:
- **Desktop**: 1440×900 (or 1920×1080)
- **Tablet**: 768×1024 (rotate to 1024×768)
- **Mobile**: 375×667 (iPhone SE) and 414×896 (iPhone 12+)

Use DevTools Device Toolbar (Cmd+Shift+M / Ctrl+Shift+M).

**Expected**:
- ✅ Panorama fills container correctly at all sizes
- ✅ No layout shift, overflow, or distortion
- ✅ Hotspots/navigation accessible and functional
- ✅ Performance targets met (adjusted for device class)

---

### Scenario I — Reduced Motion

**Target**: Respect `prefers-reduced-motion`

1. Enable OS reduced-motion setting (Windows: Settings → Accessibility → Visual effects → Animation effects Off; macOS: System Settings → Accessibility → Display → Reduce motion)
2. Repeat Scenario A and C

**Expected**:
- ✅ Scene transitions respect reduced motion (shorter/no animation)
- ✅ No duplicate/blank messages during faster transitions
- ✅ All other behavior unchanged

---

### Scenario J — Low-Performance Device (Optional)

**Target**: SC-012 (memory bounds)

Test on:
- Low-end mobile device, or
- Chrome DevTools → Performance → CPU throttling "6x slowdown" + Memory "Low-end device"

**Expected**:
- ✅ No out-of-memory crashes
- ✅ `pinFirstLevel` memory within threshold (if enabled)
- ✅ Scene cache eviction works (LRU)
- ✅ Degraded but functional experience

---

## Troubleshooting

| Symptom | Likely Cause | Check |
|---|---|---|
| Preview never appears | Missing/invalid `previewUrl` in catalog | Verify `catalog.json`; check preview file exists |
| Color flash on load | Preview vs. tile color mismatch | Compare preview.jpg vs level-0 tiles; check JPEG profiles |
| Duplicate viewer in React DevTools | Viewer recreated on re-render | Check `useEffect` deps = `[]`; viewer in `useRef` |
| Tiles re-download on revisit | Missing `immutable` header | Verify `Cache-Control` via `curl -I` |
| Format not negotiating | `canPlayType` check failing | Log `tile.source.format.selected`; test in target browser |
| Scene switch slow (>1.5s) | Scene not cached; no LRU | Check `scene.cached` logs; cache size ≤ 5 |
| High GPU memory | `pinFirstLevel` + large level 0 | Measure level 0 tiles × size; disable if >50MB |
| `viewChange` jank | No throttle | Verify throttle 50ms; check React re-render count |

---

## References

- Behavior and forbidden states: [contracts/viewer-lifecycle.md](./contracts/viewer-lifecycle.md)
- Tile source format negotiation: [contracts/tile-source.md](./contracts/tile-source.md)
- Cache headers: [contracts/cache-policy.md](./contracts/cache-policy.md)
- State machines and invariants: [data-model.md](./data-model.md)
- Root-cause analysis and decisions: [research.md](./research.md)
- Acceptance criteria: [spec.md](./spec.md) Section 8

---

## Sign-Off Checklist

Before marking feature complete, verify:

- [ ] All 10 manual scenarios pass
- [ ] Automated tests pass (backend + frontend)
- [ ] Lint and build pass
- [ ] Before/after measurements documented with:
  - Device, browser, network conditions
  - Median first-preview time (cold/warm)
  - Median stable-render time (cold/warm)
  - Scene transition time
  - Frame rate during interaction
  - Tile format distribution per browser
  - Cache header verification
  - Zero color flashes/artifacts observed
- [ ] Implementation report includes:
  - Root causes identified
  - Key technical decisions
  - Tests run and results
  - Any unresolved limitations