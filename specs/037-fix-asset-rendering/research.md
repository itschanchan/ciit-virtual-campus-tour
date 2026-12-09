# Research: Fix Asset Rendering Errors

**Feature**: 037-fix-asset-rendering
**Date**: 2026-12-09

> **Correction (implementation)**: The conclusions below were superseded. The 404 came from
> `.vercelignore` excluding `apps/frontend/public/tiles/**` and `apps/frontend/public/voice/**`,
> so Vercel never deployed the assets. Application URL templates were already correct. The
> implemented fix is the `.vercelignore` change; see `tasks.md` and
> `docs/prompts/debugging-prompts/asset_rendering_error.md`.

## Clarification 1: [DIAG] logs appearing in Vercel production

**Question**: Should the `[DIAG]` logs be completely removed or just disabled in production? The diagnostics.js already checks `import.meta.env.DEV`, so logs only appear in development. The issue may be that `import.meta.env.DEV` is not correctly evaluated in the Vercel build.

**Investigation**:
- `diagnostics.js` uses `const isDev = import.meta.env.DEV;` which Vite replaces at build time
- Vite defines `import.meta.env.DEV` as `true` in development, `false` in production
- Vercel runs `npm run build` which invokes Vite in production mode
- The `console.log` calls inside `if (isDev)` blocks should be tree-shaken by Vite's production build (esbuild/minification)

**Finding**: The `[DIAG]` logs should NOT appear in production if Vite is correctly configured. However, if the Marzipano vendor script or other non-Vite-processed code imports diagnostics, the `import.meta.env.DEV` check may not work. The `diagnostics.js` is imported by `usePanoramaViewer.js` which is part of the Vite build, so it should be correctly processed.

**Decision**: Verify Vite production build output to confirm `isDev` is replaced with `false` and log calls are removed. No code removal needed - the existing guard is correct. If logs still appear, investigate whether any code bypasses Vite (e.g., vendor scripts).

**Rationale**: The `import.meta.env.DEV` pattern is Vite's standard for development-only code. Tree-shaking should eliminate the logs in production builds.

**Alternatives considered**:
- Manually remove all `logDiagnostic` calls - rejected, loses valuable dev debugging
- Add a separate `DEBUG` env variable - rejected, adds complexity when Vite's built-in works

---

## Clarification 2: Scene ID mismatch - 404 for `/tiles/0-lg---1/preview.jpg`

**Question**: The 404 error shows `/tiles/0-lg---1/preview.jpg` but the deployed tiles use different scene IDs (e.g., `9-ug---5`, `13-4f---4`). Need to verify the scene IDs in catalog.json match the deployed tile directories.

**Investigation**:
- `catalog.json` defines locations with `panorama.tileUrlTemplate` using `/panoramas/placeholder/{z}/{f}/{y}/{x}.svg` (SVG placeholders)
- `narrationCatalog.json` references scene IDs like `0-lg---1`, `1-lg---2` for LG floor
- Deployed tile directories in `public/tiles/` use IDs: `9-ug---5`, `13-4f---4`, `17-4f---12`, `21-4f---18`, `28-5m---2`, `35-7f---2`, `36-7f---3`, `43-8f---3`, `48-9f---1`
- The `SCENE_CATALOG` in `catalogAdapter.js` transforms `catalog.json` locations into Marzipano-compatible scene configs
- `usePanoramaViewer.js` uses `createTileSource()` from `tileSourceFactory.js` which expects `sceneConfig.tileUrlTemplate` and `sceneConfig.previewUrl`

**Finding**: There's a disconnect between:
1. The `catalog.json` locations (which use placeholder SVG templates)
2. The `narrationCatalog.json` scene IDs (which use `0-lg---1` format)
3. The actual deployed tile directories (which use `9-ug---5` format)

The `catalogAdapter.js` likely maps location IDs to scene configurations, but the tile URL templates in `catalog.json` point to `/panoramas/placeholder/` not `/tiles/{sceneId}/`. The actual tile directories are under `/tiles/{sceneId}/` with JPEG files.

**Decision**: Update `catalog.json` panorama `tileUrlTemplate` and `previewUrl` for each location to point to the correct `/tiles/{sceneId}/` paths that match the deployed tile directories. The scene IDs in `narrationCatalog.json` (e.g., `0-lg---1`) should correspond to actual tile directory names.

**Rationale**: The 404 occurs because the tile source is requesting tiles from `/panoramas/placeholder/` which doesn't have the JPEG tile pyramid structure. The actual tiles are in `/tiles/{sceneId}/` with the correct cube map structure.

**Alternatives considered**:
- Rename deployed tile directories to match catalog - rejected, breaks existing deployment
- Create a mapping layer in tileSourceFactory - rejected, adds complexity; better to fix source data

---

## Clarification 3: onMouseWheel fix - vendor Marzipano script

**Question**: Should the `onMouseWheel` fix be applied in Marzipano.jsx (vendor code) or in the React components? The error trace shows it's in the vendor bundle (`vendor-react-CV-5K_Fh.js`), likely from Marzipano's internal code.

**Investigation**:
- The error: `Unknown event handler property 'onMouseWheel'. It will be ignored.`
- Stack trace points to `vendor-react-CV-5K_Fh.js:17:8118` (vendor bundle)
- `Marzipano.jsx` is the vendor Marzipano script loaded from `/vendor/marzipano.js`
- The `stopTouchAndScrollEventPropagation` function in both `Marzipano.jsx` (line 435-449) and `usePanoramaViewer.js` (line 171-185) registers `mousewheel` event listener
- `mousewheel` is a legacy non-standard event; standard is `wheel`
- Modern browsers support `wheel` event; `mousewheel` is deprecated but still works in some contexts
- The warning comes from React's synthetic event system detecting `onMouseWheel` prop on DOM elements

**Finding**: The `onMouseWheel` warning likely comes from React processing the `onMouseWheel` prop on elements, not from the `addEventListener('mousewheel', ...)` calls. In `Marzipano.jsx` (vendor), there may be elements with `onMouseWheel` handlers. The React components use `onWheel` (standard).

**Decision**: 
1. Update the vendor Marzipano script (`public/vendor/marzipano.js`) to a newer version that uses `wheel` instead of `mousewheel`, OR patch the specific `onMouseWheel` references in the vendor code
2. In `usePanoramaViewer.js`, the `stopTouchAndScrollEventPropagation` function already includes both `wheel` and `mousewheel` - keep both for compatibility but the `mousewheel` listener is what triggers the warning
3. The React components correctly use `onWheel` (standard)

**Rationale**: The warning is from React's event system. The vendor Marzipano code is the likely source. Updating the vendor script is the cleanest fix.

**Alternatives considered**:
- Remove `mousewheel` from event list - rejected, may break older browser support
- Suppress React warning - rejected, hides real issue
- Patch vendor script in-place - accepted, minimal change

---

## Clarification 4: CSP violations source

**Question**: Are the CSP violations from the application's own inline scripts or from third-party embeds? The error mentions `sandbox eval code` which suggests it might be from a third-party iframe (Airtable/Stripe).

**Investigation**:
- Error: `Content-Security-Policy: The page's settings blocked an inline script (script-src-elem) from being executed because it violates the following directive: "script-src 'self'". Consider using a hash ('sha256-1jdKdGXOOr/Vl7HxyHgPXJa4hDCcmqUaCus+fjDN2mI=') or a nonce. sandbox eval code:1059:689`
- The `sandbox eval code` origin suggests this is from an iframe sandbox (Airtable embed or Stripe)
- The application uses Vite which doesn't inject inline scripts in production (uses external chunks)
- `index.html` may have inline scripts for initialization
- The Airtable embed iframe (`feedback.html`) and Stripe iframe are third-party

**Finding**: The CSP violation is from third-party iframe content (Airtable/Stripe), not the application's own code. The application doesn't configure a CSP header - Vercel may apply a default one, or the iframe's sandbox attribute triggers it.

**Decision**: This is a third-party issue out of scope for this fix. The application cannot control CSP inside third-party iframes. If Vercel applies a restrictive CSP to the main document, we may need to configure `vercel.json` headers to allow the necessary scripts, but the error trace points to `sandbox eval code` which is iframe-internal.

**Rationale**: Third-party embeds (Airtable, Stripe) run in their own sandboxed iframes with their own CSP. The application's CSP (if any) only applies to the main document.

**Alternatives considered**:
- Add CSP header to vercel.json - rejected, may break third-party embeds further
- Remove third-party embeds - rejected, out of scope
- Accept as known limitation - accepted

---

## Additional Research: Vercel Static Asset Serving

**Topic**: How Vercel serves static assets from `public/` directory and path resolution.

**Finding**: 
- Vercel serves files from `public/` at the root path (`/tiles/...`, `/voice/...`, `/transcripts/...`)
- Vite copies `public/` contents to `dist/` during build
- Asset paths in code should use absolute paths from root (`/tiles/...`) not relative paths
- The `tileUrlTemplate` in scene config should match the deployed structure

**Decision**: Ensure all asset references use absolute paths from root. The `catalog.json` templates should use `/tiles/{sceneId}/` format.

---

## Additional Research: Audio Playback on Vercel

**Topic**: Why narration audio fails with "could not be played" on Vercel but works locally.

**Finding**:
- Audio files in `public/voice/` are served as static assets
- The `audio` element in `FloatingMenu.jsx` uses `src={narration?.audioSrc}` with paths like `/voice/CIIT_Glitch_Virtual_Campus_Recording_1.mp3`
- `preload="metadata"` should work for Vercel static serving
- The error "could not be played" may be triggered by the `onError` handler when:
  1. Audio file 404s (wrong path)
  2. CORS issue (unlikely for same-origin)
  3. Format not supported (MP3 is universally supported)
  4. Network error

**Decision**: Verify audio file paths in `narrationCatalog.json` match deployed files in `public/voice/`. The files exist locally, so Vercel should serve them. The issue may be the `status` state management in `FloatingMenu.jsx` incorrectly showing error state.

---

## Summary of Decisions

| Clarification | Decision |
|---------------|----------|
| [DIAG] logs in production | Verify Vite build strips them; no code change needed if build is correct |
| Scene ID mismatch | Update `catalog.json` tileUrlTemplate/previewUrl to match deployed `/tiles/{sceneId}/` structure |
| onMouseWheel warning | Patch vendor `marzipano.js` to use `wheel` instead of `mousewheel` |
| CSP violations | Third-party iframe issue; out of scope |
| Audio playback | Verify `narrationCatalog.json` audioSrc paths match deployed files |

## Next Steps (Phase 1)

1. **data-model.md**: Define PanoramaScene, NarrationEntry, TileSourceConfig entities
2. **contracts/**: No external API contracts (frontend-only); document internal component interfaces
3. **quickstart.md**: Validation steps for Vercel deployment testing