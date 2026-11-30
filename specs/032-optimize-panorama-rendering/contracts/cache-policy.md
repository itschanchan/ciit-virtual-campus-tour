# Contract: Cache Policy

**Feature**: 032-optimize-panorama-rendering
**Created**: 2026-11-28
**Spec**: [spec.md](../spec.md) | **Plan**: [plan.md](../plan.md) | **Data Model**: [data-model.md](../data-model.md)

This contract defines the HTTP `Cache-Control` headers for panorama assets served by the Express backend, aligned with the content-hashed URL strategy.

---

## Backend: `apps/backend/index.js` (Static Middleware Configuration)

### Middleware Setup

```javascript
const express = require('express');
const app = express();

// Panorama assets: content-hashed, immutable
app.use('/panoramas', express.static('public/panoramas', {
  maxAge: '1y',           // 31536000 seconds
  immutable: true,        // Sets "immutable" directive
  etag: false,            // Unnecessary with immutable
  lastModified: false,    // Unnecessary with immutable
  setHeaders: (res, path) => {
    // Ensure immutable on all responses under /panoramas
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    // Optional: custom header for debugging
    res.set('X-Cache-Policy', 'immutable-hashed');
  }
}));

// Other static assets: existing project policy (unchanged)
app.use(express.static('public', {
  maxAge: '1d',           // Existing default
  etag: true
}));
```

---

## Header Specification

### Panorama Assets (`/panoramas/*`)

| File Type | Cache-Control | Rationale |
|---|---|---|
| Tiles (`tile_*.jpg|webp|avif`) | `public, max-age=31536000, immutable` | Content-hashed; never changes |
| Previews (`preview.jpg|webp|avif`) | `public, max-age=31536000, immutable` | Content-hashed; never changes |
| Metadata (`metadata.json`) | `public, max-age=31536000, immutable` | Content-hashed; never changes |

### Key Directives

| Directive | Value | Purpose |
|---|---|---|
| `public` | — | Cacheable by any cache (browser, CDN, proxy) |
| `max-age` | `31536000` | 1 year freshness lifetime |
| `immutable` | — | **Critical**: Indicates response body never changes; browser skips revalidation entirely |

### Forbidden Directives for `/panoramas/*`

| Directive | Why Forbidden |
|---|---|
| `no-cache` | Forces revalidation; defeats immutable caching |
| `no-store` | Prevents caching entirely; defeats repeat-visit performance |
| `must-revalidate` | Requires revalidation when stale; conflicts with `immutable` |
| `stale-while-revalidate` | Unnecessary; `immutable` means never stale |
| `private` | Prevents shared cache; not needed for public assets |

---

## URL Structure Contract

### Asset Paths

```
/panoramas/
├── {sourceHash}/
│   ├── tile_0_0_0.jpg
│   ├── tile_0_0_0.webp
│   ├── tile_0_0_0.avif
│   ├── tile_1_0_0.jpg
│   ├── ...
│   ├── preview.jpg
│   ├── preview.webp
│   ├── preview.avif
│   └── metadata.json
```

### Source Hash

- **Algorithm**: SHA-256 of source panorama file (original equirectangular or cube-face source)
- **Length**: First 12 hex characters (48 bits; collision probability negligible for campus tour scale)
- **Stability**: Same source file → same hash → same URL → cache hit
- **Invalidation**: Different source file → different hash → new URL → automatic fresh fetch

### Catalog Mapping

`catalog.json` maps scene IDs to source hashes:

```json
{
  "main-entrance": {
    "id": "main-entrance",
    "name": "Main Entrance",
    "sourceHash": "a1b2c3d4e5f6",
    "geometry": { ... },
    "previewUrl": "/panoramas/a1b2c3d4e5f6/preview.jpg",
    "tileUrlTemplate": "/panoramas/a1b2c3d4e5f6/tile_{z}_{y}_{x}.{format}",
    "initialView": { ... },
    "hotspots": [ ... ]
  }
}
```

---

## Verification Commands

### 1. Check Headers (Development)

```bash
# Start backend
npm --prefix apps/backend run dev

# In another terminal
curl -I http://localhost:3001/panoramas/a1b2c3d4e5f6/tile_0_0_0.jpg
```

**Expected Response**:
```
HTTP/1.1 200 OK
Cache-Control: public, max-age=31536000, immutable
Content-Type: image/jpeg
X-Cache-Policy: immutable-hashed
```

### 2. Check Headers (Production Build)

```bash
# Build frontend (copies panoramas to dist/public)
npm run build

# Serve production build and test
curl -I https://your-domain.com/panoramas/a1b2c3d4e5f6/tile_0_0_0.jpg
```

### 3. Verify Immutable Behavior (Browser)

1. Open DevTools → Network tab
2. Load a panorama scene
3. Reload page (Cmd+R / Ctrl+R)
4. Verify tiles show `(from disk cache)` or `(from memory cache)` with **no** 304/200 revalidation requests

### 4. Verify Hash Invalidation

1. Re-upload a panorama source (different image)
2. New `sourceHash` generated in catalog
3. Load scene — verify new tiles fetched (200, not cached)
4. Reload — verify new tiles cached

---

## Invariants

1. **All `/panoramas/*` responses** include `Cache-Control: public, max-age=31536000, immutable`.
2. **No `ETag` or `Last-Modified`** on `/panoramas/*` (redundant with `immutable`).
3. **Same source hash** = same content = cache hit guaranteed.
4. **New source hash** = new URL = automatic cache miss (fresh fetch).
5. **Format variants** (jpg/webp/avif) share same hash path; only extension differs.
6. **No manual versioning** required; hash computed from source content.

---

## Test Scenarios

| Scenario | Expected |
|---|---|
| First visit (cold cache) | Tiles downloaded (200); cached with immutable headers |
| Reload (warm cache) | Tiles served from cache; **no network requests** for tiles |
| Revisit next day | Tiles served from cache; **no network requests** |
| Re-upload same image | Same hash; cache hit; no re-download |
| Re-upload different image | New hash; new tiles downloaded; old cache entries orphaned (harmless) |
| Format negotiation (AVIF→WebP) | Both formats under same hash path; both cached immutably |
| HTTP/2 multiplexing | Multiple tile requests parallelized; all cached |