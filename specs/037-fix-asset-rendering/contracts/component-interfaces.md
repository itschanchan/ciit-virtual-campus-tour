# Component Interface Contracts

**Feature**: 037-fix-asset-rendering
**Version**: 1.0.0
**Date**: 2026-12-09

## Overview

Internal React component interfaces for the panorama viewer and narration system. These define the props, callbacks, and expected behaviors for components modified by this fix.

---

## PanoramaViewer Component

**File**: `apps/frontend/src/components/PanoramaViewer.jsx`

### Props
```typescript
interface PanoramaViewerProps {
  location: Location | null;           // Current location from catalog
  onReady: (sceneId: string) => void;  // Called when scene displays
  onError: (message: string) => void;  // Called on load/switch failure
  onSceneChange: (sceneId: string) => void; // Called when scene switches
}
```

### Behavior Contract
- **Initialization**: Creates `usePanoramaViewer` hook with `containerRef`, `initialSceneId`, `SCENE_CATALOG`
- **Missing Panorama**: If `!location?.panorama` or no scenes, shows "No panorama available yet." error state immediately
- **Scene Switching**: Delegates to hook's `switchScene()`, syncs sidebar via `onSceneChange`
- **Error Handling**: Calls `onError` with message; displays error UI with role="alert"
- **Keyboard Controls**: Arrow keys pan, +/- zoom (handled by component, not hook)

### State Derivation
- `missingPanorama`: Derived from props (no location or no panorama data)
- `status`: `missingPanorama ? 'error' : viewerStatus` (from hook)

---

## usePanoramaViewer Hook

**File**: `apps/frontend/src/hooks/usePanoramaViewer.js`

### Parameters
```typescript
interface UsePanoramaViewerOptions {
  containerRef: React.RefObject<HTMLElement>; // #pano div
  initialSceneId: string;                      // First scene to load
  catalog: Record<string, SceneConfig>;        // SCENE_CATALOG
  enabled?: boolean;                           // Default true; false skips init
  onReady?: (sceneId: string) => void;         // Scene ready callback
  onError?: (error: Error, sceneId: string) => void; // Error callback
}
```

### Returns
```typescript
interface UsePanoramaViewerReturn {
  viewerStatus: 'loading' | 'ready' | 'error'; // Viewer lifecycle state
  currentSceneId: string | null;               // Currently displayed scene
  switchScene: (sceneId: string) => void;      // Programmatic scene switch
}
```

### Behavior Contract
- **Single Viewer**: Creates ONE Marzipano.Viewer instance per mount
- **Scene Cache**: LRU cache (max 5 scenes) with GPU memory bounds
- **Scene Creation**: `createTileSource()` → `createGeometry()` → `createView()` → `viewer.createScene()`
- **Diagnostics**: Attaches tile/network/view/render listeners (dev only)
- **Cleanup**: On unmount, destroys all cached scenes, viewer, removes listeners
- **Error Propagation**: Catches scene creation/switch errors, calls `onError`, sets status='error'

### Diagnostics (Development Only)
- Emits structured logs via `diagnostics.js` when `import.meta.env.DEV === true`
- Events: viewer.created/destroyed, scene.created/cached/switched/destroyed/error, tile.request.start/complete/error, preview.load.start/complete/error, render.complete, view.change, webgl.context.lost/restored, resize
- Production builds MUST tree-shake all diagnostic code

---

## createTileSource Function

**File**: `apps/frontend/src/lib/tileSourceFactory.js`

### Parameters
```typescript
interface TileSourceConfig {
  id: string;                           // sceneId
  tileUrlTemplate: string;              // Template with {z},{f},{y},{x},{format}
  previewUrl?: string;                  // Preview template with {format}
  formatPriority?: string[];            // Default: ['jpg']
  concurrency?: number;                 // Default: 4
}
```

### Returns
```typescript
Marzipano.ImageUrlSource & {
  selectedFormat: string;               // 'jpg' | 'webp' | 'avif'
  formatPriority: string[];
  sceneId: string;
}
```

### Behavior Contract
- **Format Detection**: `detectBestFormat()` checks canvas.toDataURL support
- **Fallback Order**: Tries formatPriority in order, falls back to 'jpg'
- **Template Resolution**: Replaces `{format}` in tileUrlTemplate and previewUrl
- **Diagnostics**: Emits `tile.sourceFormatSelected` event (dev only)
- **Source Options**: Sets concurrency, cubeMapPreviewUrl

---

## FloatingMenu Component

**File**: `apps/frontend/src/components/FloatingMenu.jsx`

### Props (relevant to narration)
```typescript
interface FloatingMenuProps {
  narration: NarrationEntry | null;     // Current narration data
  status: 'idle' | 'loading' | 'playing' | 'paused' | 'ended' | 'blocked' | 'error';
  onPlay: () => void;                   // Play button handler
  onPause: () => void;                  // Pause button handler
  onStatusChange: (status: string) => void; // Status updates from audio events
  muted: boolean;                       // Mute state
  onMuteToggle: (event) => void;        // Mute toggle handler
  floorLabel: string;                   // Current floor for transcript persistence
}
```

### Audio Element Contract
```jsx
<audio
  ref={audioRef}
  src={narration?.audioSrc ?? undefined}
  preload="metadata"
  className="hidden"
  aria-hidden="true"
  onPlay={() => onStatusChange?.('playing')}
  onEnded={() => onStatusChange?.('ended')}
  onError={() => onStatusChange?.('error')}
/>
```

### Behavior Contract
- **Single Audio Element**: Always mounted (even when sidebar covers panel)
- **Status Sync**: `useEffect` applies `status` prop to audio element (play/pause)
- **User Activation**: Play button calls `audio.play()` directly for browser policy
- **Error Handling**: `onError` → `onStatusChange('error')` → shows "could not be played" message
- **Transcript Persistence**: `transcriptOpen` state saved to localStorage per floor
- **Blocked State**: Autoplay blocked → shows "Press play to start" message (not error)

---

## NarrationTranscript Component

**File**: `apps/frontend/src/components/NarrationTranscript.jsx`

### Props
```typescript
interface NarrationTranscriptProps {
  src: string;  // transcriptSrc from NarrationEntry (e.g., "/transcripts/Transcript_1.md")
}
```

### Behavior Contract
- **Loading**: Shows "Loading transcript..." with role="status"
- **Empty/Error**: Shows "Transcript not available yet."
- **Success**: Splits by double-newline, renders paragraphs with `text-muted` styling
- **Caching**: Uses `loadTranscript()` which caches by src URL
- **API Transcripts**: Handles `/api/public/transcripts/` URLs (JSON response with `transcript` field)

---

## Diagnostics Module

**File**: `apps/frontend/src/lib/diagnostics.js`

### Exports
```typescript
function logDiagnostic(event: string, payload: object): void;
const diagnostics = {
  viewer: { created, destroyed },
  scene: { created, cached, switched, destroyed, error },
  tile: { sourceFormatSelected, requestStart, requestComplete, requestError, formatFallback },
  preview: { loadStart, loadComplete, loadError },
  render: { complete },
  view: { change },
  webgl: { contextLost, contextRestored },
  resize: (sceneId) => void;
};
```

### Behavior Contract
- **Guard**: `const isDev = import.meta.env.DEV;` - only logs in development
- **Production**: All calls no-op; Vite should tree-shake in production build
- **No Side Effects**: No external network calls, no state mutation

---

## Verification Checklist

- [ ] `PanoramaViewer` correctly derives `missingPanorama` from location prop
- [ ] `usePanoramaViewer` creates single viewer, caches scenes (max 5)
- [ ] `createTileSource` resolves templates with correct format
- [ ] `FloatingMenu` audio element always mounted, status sync works
- [ ] `NarrationTranscript` loads from correct transcriptSrc paths
- [ ] `diagnostics.js` emits zero logs in production build (verify dist/)
- [ ] No `onMouseWheel` references in vendor Marzipano script