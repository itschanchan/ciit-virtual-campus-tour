# Data Model: Fix glitch.png Image 404 on Vercel

This feature introduces no persistent data entities. It is a frontend static-asset relocation and CSS reference update. The following lightweight model describes the asset and its reference.

## Entities

### StaticAsset
Represents a single static image asset served by the frontend.

| Field | Description |
|-------|-------------|
| id | Logical identifier, e.g. `glitch.png` |
| location | Deployment path where the asset is served, e.g. `public/assets/glitch.png` |
| urlPath | URL path browsers request, e.g. `/assets/glitch.png` |
| servedBy | The static file server (Vite dev server / Vercel edge) |

### AssetReference
Represents a reference to a static asset from application code.

| Field | Description |
|-------|-------------|
| sourceFile | The file containing the reference, e.g. `src/index.css` |
| reference | The URL expression, e.g. `url('/assets/glitch.png')` |
| count | Number of occurrences in the source file (3) |
| target | The `StaticAsset` the reference resolves to |

## Validation Rules

- A `StaticAsset` for `glitch.png` must exist at `public/assets/glitch.png` so Vite/Vercel serves it at `/assets/glitch.png`.
- Every `AssetReference` to `glitch.png` in `src/index.css` must resolve to `/assets/glitch.png`, not a bare relative `url('glitch.png')`.
- The asset must be present in the build output (`dist/assets/glitch.png` or `dist/...`) on every deployment.
- No backend route or `vercel.json` rewrite is required for `public/` assets.

## State Transitions

- Before fix: `glitch.png` at `src/assets/glitch.png` and `public/glitch.png`; CSS references `url('glitch.png')` unresolved → built CSS requests `/assets/glitch.png` → 404 on Vercel.
- After fix: `glitch.png` at `public/assets/glitch.png`; CSS references `url('/assets/glitch.png')` → built CSS requests `/assets/glitch.png` → served at HTTP 200.

## Relationships

- `AssetReference` (in `src/index.css`) → `StaticAsset` (`public/assets/glitch.png` → `/assets/glitch.png`) is the deployment-time mapping that must hold for the image to load.
- No entities are persisted to MongoDB or any backend store for this feature.
