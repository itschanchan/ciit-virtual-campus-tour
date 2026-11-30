# Contract: Viewer Lifecycle

**Feature**: 032-optimize-panorama-rendering
**Created**: 2026-11-28
**Spec**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Data Model**: [data-model.md](../data-model.md)

This contract defines the Marzipano viewer component's lifecycle management: single-instance creation, scene switching with caching, cleanup, and React integration.

---

## Component: `apps/frontend/src/components/PanoramaViewer.jsx`

### Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `sceneId` | string | Yes | Current scene ID from catalog |
| `catalog` | object | Yes | Full `catalog.json` object |
| `onSceneReady` | function | No | Callback(sceneId) when scene fully loaded |
| `onError` | function | No | Callback(error, sceneId) on load/switch failure |

### State (Internal)

| State | Type | Description |
|---|---|---|
| `viewerRef` | `useRef<Marzipano.Viewer \| null>` | The single viewer instance |
| `sceneCacheRef` | `useRef<Map<string, Marzipano.Scene>>` | Created scenes, max 5 |
| `currentSceneIdRef` | `useRef<string \| null>` | Active scene ID |
| `lifecyclePhaseRef` | `useRef<string>` | `"initializing" \| "ready" \| "switching" \| "destroyed"` |
| `resizeObserverRef` | `useRef<ResizeObserver \| null>` | Container resize handler |

---

## Lifecycle API

### 1. Viewer Creation (Mount)

```javascript
// In useEffect with [] deps
const viewer = new Marzipano.Viewer(container, {
  stage: {
    // Supported options only (per installed version)
    antialias: true,
    preserveDrawingBuffer: false,
    generateMipmaps: true
  }
});
viewerRef.current = viewer;
lifecyclePhaseRef.current = 'ready';
log('viewer.created', { timestamp: Date.now() });
```

**Guarantees**:
- Runs exactly once per component mount
- `container` is a stable DOM ref (no layout shifts)
- Stage options use only documented Marzipano APIs

### 2. Scene Creation / Retrieval

```javascript
function getOrCreateScene(sceneId) {
  const cache = sceneCacheRef.current;
  if (cache.has(sceneId)) {
    log('scene.cached', { sceneId });
    return cache.get(sceneId);
  }
  const config = catalog[sceneId];
  const source = createTileSource(config);
  const geometry = new Marzipano[config.geometry.type === 'cube' ? 'CubeGeometry' : 'EquirectGeometry'](config.geometry);
  const scene = viewer.createScene({
    source,
    geometry,
    view: config.initialView,
    pinFirstLevel: config.pinFirstLevel || false
  });
  // Add hotspots from config.hotspots
  cache.set(sceneId, scene);
  if (cache.size > 5) evictLRU(cache);
  log('scene.created', { sceneId, cacheSize: cache.size });
  return scene;
}
```

**Guarantees**:
- Scene created at most once per scene ID per viewer lifetime
- LRU eviction keeps cache ≤ 5 scenes
- `pinFirstLevel` set from scene config (after memory audit)

### 3. Scene Switching

```javascript
async function switchScene(newSceneId) {
  if (newSceneId === currentSceneIdRef.current) return;
  lifecyclePhaseRef.current = 'switching';
  const newScene = getOrCreateScene(newSceneId);
  viewer.switchScene(newScene, {
    // Transition options if supported
  });
  currentSceneIdRef.current = newSceneId;
  lifecyclePhaseRef.current = 'ready';
  onSceneReady?.(newSceneId);
  log('scene.switched', { from: previousId, to: newSceneId });
}
```

**Guarantees**:
- No viewer recreation
- Previous scene retained in cache (not destroyed)
- `switchScene` called with cached or new scene
- `onSceneReady` fires after switch completes

### 4. View Change Handling (Throttled)

```javascript
const viewChangeHandler = throttle((view) => {
  // Only update React state if UI needs it (e.g., compass, hotspot positions)
  if (needsViewUpdate) {
    setView({ yaw: view.yaw(), pitch: view.pitch(), fov: view.fov() });
  }
}, 50); // 50ms throttle or requestAnimationFrame

viewer.addEventListener('viewChange', viewChangeHandler);
```

**Guarantees**:
- High-frequency `viewChange` does not trigger React re-renders
- State updates only for UI-critical values
- Throttle: 50ms or `requestAnimationFrame` (whichever is simpler)

### 5. Cleanup (Unmount)

```javascript
// In useEffect return function
viewer.removeEventListener('viewChange', viewChangeHandler);
resizeObserverRef.current?.disconnect();
sceneCacheRef.current.forEach((scene) => viewer.destroyScene(scene));
viewer.destroy();
viewerRef.current = null;
lifecyclePhaseRef.current = 'destroyed';
log('viewer.destroyed', { timestamp: Date.now() });
```

**Guarantees**:
- All event listeners removed
- All cached scenes destroyed via `viewer.destroyScene()`
- Viewer destroyed via `viewer.destroy()`
- No memory leaks (WebGL contexts, textures, timers)

### 6. Resize Handling

```javascript
const resizeObserver = new ResizeObserver(() => {
  if (viewerRef.current) viewerRef.current.resize();
});
resizeObserver.observe(container);
resizeObserverRef.current = resizeObserver;
```

**Guarantees**:
- Viewer resizes when container size changes
- No layout thrashing

---

## Diagnostic Events

| Event | Payload |
|---|---|
| `viewer.created` | `{ timestamp }` |
| `viewer.destroyed` | `{ timestamp }` |
| `scene.created` | `{ sceneId, cacheSize }` |
| `scene.cached` | `{ sceneId }` |
| `scene.switched` | `{ from, to }` |
| `scene.destroyed` | `{ sceneId, reason: "lru" \| "unmount" }` |
| `view.change` | `{ sceneId, yaw, pitch, fov }` (throttled) |
| `webgl.context.lost` | `{ sceneId }` |
| `webgl.context.restored` | `{ sceneId }` |

---

## Invariants

1. **Single viewer**: `viewerRef.current` is never reassigned after mount.
2. **Cache bound**: `sceneCacheRef.current.size ≤ 5` always.
3. **No stale scenes**: Evicted scenes are destroyed via `viewer.destroyScene()`.
4. **Cleanup completeness**: Unmount removes all listeners, destroys all scenes, destroys viewer.
5. **Switch atomicity**: `switchScene` never leaves viewer in intermediate state.
6. **Throttle compliance**: `viewChange` handler called at most once per 50ms.

---

## Test Scenarios

| Scenario | Expected |
|---|---|
| Mount → unmount | Viewer created once, destroyed once, no leaks |
| Mount → switch A→B→A | Scene A cached; second switch to A uses cached scene |
| Switch 6 scenes | LRU evicts oldest; 5 scenes in cache |
| Rapid switch A→B→C | No duplicate viewer; final scene = C |
| Resize container | `viewer.resize()` called |
| Unmount during switch | Cleanup waits for switch or cancels gracefully |
| viewChange fires 60fps | React state updated ≤ 20fps (50ms throttle) |