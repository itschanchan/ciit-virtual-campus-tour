# Feature Specification Prompt: Optimize Marzipano Panorama Loading, Rendering, and Visual Stability

**Intended use:** Provide this document to OpenCode / Spec Kit as the feature request for the existing MERN virtual campus tour project.
**Primary objective:** Diagnose and fix slow panorama loading/rendering and unintended color flashes or visual artifacts, while preserving the existing application architecture and tour behavior.

---

## 1. Role and Instructions

Act as a senior full-stack JavaScript engineer with practical experience in React, Node.js, Express, MongoDB, browser performance, WebGL, and Marzipano.

Work within the **existing repository**. Do not assume that the project follows a particular folder structure, Marzipano integration pattern, image format, deployment provider, or tile layout. Inspect the source code and configuration before proposing or changing anything.

Use the repository's configured **Spec Kit workflow**. First inspect the existing Spec Kit instructions, templates, constitution, and feature conventions. Create or update the feature specification, then produce the implementation plan and tasks using the workflow available in this repository. Do not invent Spec Kit commands or overwrite existing project rules. Keep the generated artifacts consistent with the project's established naming and directory conventions.

Do not immediately rewrite the panorama viewer. Establish the current implementation, identify the causes of the reported problems, and make the smallest changes that solve them.

## 2. Project Context

The application is a virtual campus tour built with the MERN stack:

- **Frontend:** React (inspect the actual React version and current state/lifecycle approach).
- **Backend:** Node.js and Express.
- **Database:** MongoDB.
- **Panorama viewer:** Marzipano.
- **Panorama assets:** JPEG (`.jpg`) images. Determine whether the current viewer consumes single equirectangular panoramas, cube-map faces, multiresolution tiles, preview images, or a combination. Do not infer the format from the file extension alone.

The virtual tour contains multiple campus locations/scenes. Users can navigate between scenes and interact with the existing tour interface, including any hotspots or navigation controls already implemented.

### Current problems

1. Some panoramic images take too long to appear or reach their sharp, fully rendered state.
2. During loading or scene transitions, unwanted colors, color flashes, blank areas, or other temporary visual artifacts sometimes appear before the panorama renders correctly.
3. Loading behavior may vary between first visits, repeat visits, scene changes, and different network conditions.

The exact cause is not yet known. Diagnose it using the actual project code, generated panorama assets, browser behavior, and network requests. Do not assume all three symptoms share one cause.

## 3. Goals

1. Reduce the time before users see a valid panorama preview.
2. Reduce the time before the visible panorama reaches a stable, appropriately sharp rendering level.
3. Eliminate unintended color flashes, incorrect previews, blank patches, and tile-loading artifacts.
4. Make panning, zooming, and scene transitions smooth without excessive CPU, GPU, memory, or network usage.
5. Avoid duplicate viewer initialization, unnecessary asset requests, and avoidable texture reloads.
6. Make panorama loading failures diagnosable instead of silently leaving an incomplete view.
7. Preserve existing scene data, hotspot positions, navigation, visual design, routes, API contracts, and unrelated functionality.

## 4. Non-Goals and Guardrails

- Do not migrate away from Marzipano or replace it with another panorama library.
- Do not rewrite the MERN application or introduce a new state-management library solely for this optimization.
- Do not change the panorama source format or regenerate every panorama unless investigation demonstrates that the current assets or generation settings are part of the problem.
- Do not introduce a CDN, cloud storage provider, image-processing service, or paid infrastructure without first confirming the current hosting setup and documenting why a change is necessary.
- Do not increase request concurrency, preload every scene, pin every texture level, or retain every scene in memory without considering browser/device limits and measuring the result.
- Do not hide loading defects with a colored overlay, arbitrary delay, forced fade, or CSS workaround. A neutral loading background may be used only as a deliberate UI state; it is not a substitute for fixing incorrect assets or rendering behavior.
- Do not remove existing comments, features, or code conventions unnecessarily.
- Keep the implementation readable, modular, and consistent with the project's current tech stack.

## 5. Required Repository Audit

Before implementation, inspect and document the following:

### 5.1 Marzipano integration

- Locate where `Marzipano.Viewer` is created and where its lifecycle is managed.
- Locate all `viewer.createScene`, scene-switching, geometry, view, source, hotspot, and viewer cleanup code.
- Identify whether the viewer is initialized more than once because of React re-renders, route changes, effects, or changing dependencies.
- Identify how scene objects are stored, reused, loaded, switched, and destroyed.
- Check whether event listeners and observers are correctly removed during cleanup.
- Inspect the installed Marzipano package version from the package manifest and lockfile. Validate all API usage against that installed version and its actual typings/source/documentation where available.
- **Record the current `ImageUrlSource` concurrency value** (default is 4 if unspecified). Find where `Marzipano.ImageUrlSource.fromString()` or a custom source is instantiated and note the `concurrency` option passed. This is the baseline for Section 6.2 benchmarking.

### 5.2 Panorama assets and generation pipeline

- Find the panorama source files, generated JPEGs, preview images, tile directories, metadata, and URL templates.
- Trace how original panoramas are converted into the assets consumed by Marzipano. Identify the tool, script, command, or service that generates them.
- Determine the actual geometry and source type (for example, cube geometry with multiresolution tiles or equirectangular geometry).
- Verify image dimensions, tile dimensions, level sizes, face names/order where applicable, JPEG validity, file naming, URL construction, and consistency between preview and high-resolution assets.
- Check whether the preview is stale, incorrectly generated, encoded in a different orientation/color appearance, or inconsistent with the tiled images.
- Confirm that the configured geometry levels and URL placeholders match the generated files exactly.

### 5.3 Network and hosting

- Identify where static panorama assets are served from: Express, the frontend public directory, object storage, or a CDN.
- Inspect actual browser Network-panel behavior or available request logs for tile request waterfalls, latency, failed responses, redirects, 404/403 responses, incorrect MIME types, and cache hits/misses.
- Determine the negotiated HTTP protocol (HTTP/1.1, HTTP/2, or HTTP/3) from real response/connection data when possible. Do not assume the host supports a protocol.
- Inspect current cache headers, asset versioning, CORS behavior for cross-origin assets, and whether the same assets are downloaded repeatedly.

### 5.4 React and rendering workload

- Check whether the viewer container is stable across renders and whether its dimensions are correct before Marzipano initializes.
- Check whether React state is updated excessively during pointer movement or `viewChange` events.
- Inspect overlays, CSS filters, shadows, animations, and other DOM work layered above the panorama. Profile before disabling visual effects.
- Check browser console messages for WebGL context loss, texture errors, image decode failures, and memory warnings.

## 6. Functional and Technical Requirements

### 6.1 Improve first-visible rendering and preview behavior

- Verify that each scene can show a valid, correctly oriented preview while higher-resolution content is loading.
- For cube-map sources, verify that `cubeMapPreviewUrl` points to a valid preview containing the expected six faces in the correct order for the installed Marzipano version. Verify the preview dimensions and how it corresponds to the generated cube-map assets.
- Do not apply cube-map preview configuration to equirectangular sources unless the actual source implementation supports and requires it.
- Evaluate `pinFirstLevel` as an optional fallback strategy. Marzipano documents this as a scene-creation option (`pinFirstLevel: true`) that keeps the first level available as a last-resort fallback, at the cost of memory. Enable it only after confirming the scene's level structure and testing memory impact.
- Do not call `scene.pinFirstLevel()` as if it were a documented `Scene` method. Do not confuse the `Layer#pinFirstLevel()` method with the `Viewer#createScene()` option.

### 6.1.x Support multiple image formats with graceful fallback

- Abstract the Marzipano source creation behind a factory that selects the best available format per browser (AVIF → WebP → JPEG).
- Generate tiles in multiple formats during the panorama pipeline; name them consistently (e.g., `tile_{z}_{y}_{x}.{avif|webp|jpg}`).
- Configure `ImageUrlSource.fromString()` with a URL template that uses a format placeholder, resolved at runtime via `picture`/`source` logic or a small client-side format detector.
- Verify Marzipano's `ImageUrlSource` loads the selected format correctly — test decode performance and memory on target devices.
- Do not assume all browsers support AVIF/WebP; always include JPEG as ultimate fallback.
- Document the format generation pipeline and URL template so future format additions require only pipeline changes, not viewer code changes.

### 6.2 Tune tile-request concurrency carefully

- Verify how `Marzipano.ImageUrlSource.fromString()` or the project's custom source is configured.
- The documented `ImageUrlSource` option `concurrency` controls the maximum number of simultaneous tile requests per source instance; the documented default is 4.
- Benchmark a small set of reasonable values, such as 4, 6, and 8, using the actual host, tile size, network protocol, and representative devices.
- Choose a value based on measured first-preview time, stable-render time, request failures, bandwidth, and responsiveness. Do not assume a larger value is always faster.
- Avoid creating duplicate source instances or parallel requests for the same tile without a clear reason.

### 6.3 Use supported WebGL configuration

- Confirm the actual stage implementation used by the installed Marzipano version.
- Marzipano's documented viewer accepts a `stage` options object, and its WebGL stage documents options such as `antialias`, `preserveDrawingBuffer`, and `generateMipmaps`.
- Do not add undocumented options such as `stage: { type: 'webgl' }` or assume a CSS3D fallback exists. The stage's `type` is a property of the WebGL stage, not necessarily a constructor option.
- `preserveDrawingBuffer` is documented with a default of `false`; leave the default unless a verified application requirement needs another value.
- Do not enable mipmap generation or antialiasing indiscriminately. Consider image dimensions, device capabilities, memory cost, and visible quality.

### 6.4 Manage scenes and memory safely

- Create the Marzipano viewer once for the lifetime of its mounted viewer container, using the existing React conventions (typically a ref and an effect with correct dependencies).
- Ensure cleanup destroys the viewer when its owning component is unmounted, using the supported API for the installed Marzipano version.
- Reuse existing scene instances when appropriate and switch scenes through supported Marzipano scene/viewer methods.
- Do not recreate the viewer whenever a user selects another campus location.
- Evaluate a bounded scene cache or nearby-scene preload strategy only if scene transitions are measurably slow.
- Do not assume `scene.load()` is a supported API. Verify every proposed preload method against the installed package. If a preload approach is used, ensure it does not trigger unnecessary full-resolution downloads or excessive GPU memory use.
- Use `viewer.destroyScene(scene)` only when a scene is no longer needed and its removal is consistent with the chosen cache policy. Do not destroy the previous scene automatically after every transition if users are likely to revisit it.
- Account for the memory cost of pinned levels and preloaded scenes. Test on devices with limited GPU memory.
- Browser storage persistence (localStorage, IndexedDB, Cache API) is **not required** for this feature. The HTTP cache with appropriate `Cache-Control` headers (Section 6.6) satisfies repeat-visit performance. Do not implement client-side asset caching unless offline support becomes a documented requirement.

### 6.5 Correct unintended colors and visual artifacts

Investigate the root cause before changing CSS or rendering settings. Specifically:

- Compare the preview image, first-level tiles, and higher-resolution tiles for color, brightness, orientation, and content consistency.
- Verify cube-face ordering and tile coordinate mapping when cube geometry is used.
- Check whether the wrong tile URL, stale cached image, failed request, missing tile, or incorrect fallback asset is being displayed.
- Check JPEG files for corruption, unexpected color profiles, incompatible dimensions, or inconsistent export settings.
- Check whether the panorama container or an overlay is briefly showing through because the intended preview or texture is not ready.
- Inspect WebGL texture and image-loading errors, including failures during rapid scene changes.
- Check whether CSS opacity, blend modes, filters, transitions, or overlay effects create the apparent color flash.
- Verify that the issue is not caused by a previous scene remaining visible during a transition or by a stale scene/asset reference.
- Do not add arbitrary color correction, tint removal, or forced canvas clearing unless profiling and asset inspection identify that as the actual cause.

### 6.6 Improve static asset delivery and caching

**First, audit the current URL strategy** (Section 5.3 must document this):
- Are panorama URLs versioned (e.g., `scene1-v2.jpg`), content-hashed (e.g., `scene1-a1b2c3.jpg`), or overwritten in place?
- Does the deployment pipeline rename files on change, or overwrite?

**Then choose a cache policy compatible with that strategy**:

| URL Strategy | Recommended `Cache-Control` | Update Behavior |
|--------------|----------------------------|-----------------|
| Versioned / content-hashed (immutable) | `public, max-age=31536000, immutable` | Automatic — new URL = fresh fetch |
| Overwritten in place (mutable) | `public, max-age=86400, must-revalidate` | Updates propagate within 24h (or use `stale-while-revalidate`) |
| Mixed / uncertain | `public, max-age=3600, stale-while-revalidate=86400` | Safe default; revalidates in background |

- **Do not** apply `immutable` to mutable URLs.
- **Do not** use `no-cache` or `no-store` for panorama tiles — defeats browser cache entirely.
- If using a CDN/Express static middleware, set headers there. Verify with `curl -I` and browser Network panel.
- Keep tile URLs stable across format variants (e.g., same path, different extension) so format negotiation doesn't bust cache.

### 6.7 Keep React and overlay rendering efficient

- Prevent unnecessary React re-renders from Marzipano view updates. Do not place high-frequency `viewChange` values into broad application state unless the UI genuinely needs them.
- If the application needs view-change UI updates, throttle or batch them appropriately and clean up event listeners.
- Profile expensive overlays and effects while panning. Only disable or simplify `backdrop-filter`, shadows, animations, or other compositing effects when profiling shows that they materially reduce frame rate.
- Keep the panorama container dimensions stable and ensure resize handling is correct.
- Preserve all existing interaction behavior, including mouse, touch, zoom, hotspots, and scene navigation.

## 7. Diagnostics and Performance Measurements

Establish a repeatable baseline before making performance changes. Collect measurements on representative scenes and devices where possible.

At minimum, distinguish these milestones:

1. **Viewer ready:** the viewer has been initialized.
2. **First valid preview:** users can see the correct panorama content, even if it is low resolution.
3. **Stable render:** Marzipano reports a stable completed render, with no missing textures or fallback tiles still required for the visible view.
4. **Scene transition complete:** the destination scene is visible and interactive.

Use browser Performance tools, Network tools, and supported Marzipano events where appropriate. Investigate events such as `renderComplete`, `viewChange`, `networkError`, `textureStartLoad`, `textureLoad`, `textureError`, and `textureUnload` only after confirming their availability and signatures in the installed version.

Record, where practical:

- First-preview time and stable-render time.
- Scene-transition time.
- Number of tile requests and failed requests.
- Tile response sizes, latency, cache status, and negotiated network protocol.
- CPU/GPU symptoms, dropped frames, memory pressure, and WebGL context-loss messages.
- Cold-cache versus warm-cache behavior.

Do not invent performance numbers. Compare before and after using the same scene, viewport, device, and network conditions. Report median and slower-tail results when enough samples are available.

## 8. Acceptance Criteria

The feature is complete only when the following criteria are addressed and verified:

- [ ] The Marzipano integration and panorama-generation pipeline have been audited and documented.
- [ ] The root cause or causes of slow rendering and unwanted color/visual artifacts have been identified, or any remaining uncertainty is clearly documented with evidence.
- [ ] A valid preview appears before high-resolution content finishes loading, where the asset/source architecture supports previews.
- [ ] Preview images and detail tiles match in orientation, color appearance, geometry, and scene identity.
- [ ] Panorama tiles load in the best available format per browser (AVIF > WebP > JPEG) with no visible artifacts or decode failures.
- [ ] Format fallback works correctly when a browser lacks support for the preferred format.
- [ ] Tile URL templates and generation pipeline support adding new formats without viewer code changes.
- [ ] No unintended color flashes, incorrect previews, persistent blank patches, or missing visible tiles occur during normal loading and navigation tests.
- [ ] Tile concurrency and scene preloading/caching are based on measurements rather than assumptions.
- [ ] The viewer is not recreated on ordinary React re-renders or scene changes.
- [ ] Scene and viewer cleanup prevents avoidable memory leaks and duplicate event listeners.
- [ ] No unsupported Marzipano API calls or unverified configuration options are introduced.
- [ ] Panorama assets receive correct cache behavior for the actual hosting and URL-versioning strategy.
- [ ] Existing hotspots, navigation, scene data, responsive layout, and unrelated application features continue to work.
- [ ] Console and network errors are resolved or explicitly documented if they originate outside the application.
- [ ] Before/after measurements and test conditions are included in the implementation report.

Where exact numeric targets are not already defined by the project, establish a baseline first and propose realistic targets based on that baseline. Do not invent arbitrary universal thresholds.

## 9. Testing Requirements

Test at least the following scenarios:

1. Open a panorama with an empty browser cache.
2. Revisit the same panorama with a warm cache.
3. Switch repeatedly between several campus scenes.
4. Pan rapidly across multiple directions while higher-resolution tiles are loading.
5. Zoom in and out while tiles are being requested.
6. Navigate through hotspots while a previous scene is still transitioning.
7. Simulate a slower or throttled network and observe fallback behavior.
8. Test a failed or missing tile and confirm that the error is diagnosable and does not leave misleading visual artifacts.
9. Resize the viewer and test the existing desktop, tablet, and mobile layouts.
10. Test on at least one lower-performance device or constrained browser environment when available.

Use the project's existing test framework. Add focused tests for any new lifecycle, cache, or asset-configuration logic where practical. Do not add a large testing dependency for a small change without justification.

## 10. Expected Spec Kit and Engineering Deliverables

Follow the repository's Spec Kit workflow and produce the corresponding artifacts, including:

1. **Feature specification:** problem statement, user impact, goals, requirements, constraints, and acceptance criteria.
2. **Implementation plan:** current architecture, proposed changes, relevant files/modules, risks, and validation approach.
3. **Task breakdown:** small, ordered, testable implementation tasks.
4. **Implementation:** focused code/configuration changes that satisfy the approved specification.
5. **Verification report:** files changed, root cause, important technical decisions, tests run, before/after measurements, and any unresolved limitations.

Do not fabricate filenames or claim tests passed when they were not run. Reference the real files and commands discovered in the repository. If a required measurement cannot be collected in the current environment, explain the limitation and provide a reproducible manual test procedure.

## 11. Implementation Priority

Use this priority order unless repository evidence indicates another order is more appropriate:

1. Fix incorrect, missing, inconsistent, or stale panorama/preview assets and URL/geometry mismatches.
2. Fix viewer lifecycle, duplicate initialization, scene-switching, and cleanup problems.
3. Improve first-preview and tile-loading behavior using verified Marzipano options.
4. Tune static asset hosting, cache headers, and request concurrency based on measurements.
5. Optimize overlays and other rendering work only when profiling identifies a bottleneck.
6. Add or improve diagnostics and regression tests.

Prefer fixing the underlying source of a problem over compensating for its symptoms.

## 12. Authoritative Technical References

Use these official references as a starting point, but always verify compatibility with the version installed in the repository:

- Marzipano documentation: https://www.marzipano.net/docs.html
- Viewer API: https://www.marzipano.net/reference/Viewer.html
- Scene API: https://www.marzipano.net/reference/Scene.html
- ImageUrlSource API: https://www.marzipano.net/reference/ImageUrlSource.html
- WebGlStage API: https://www.marzipano.net/reference/WebGlStage.html
- Layer API: https://www.marzipano.net/reference/Layer.html

**Final instruction:** Treat this as a performance and rendering-stability feature for the existing virtual campus tour. Inspect first, specify second, implement third, and verify last. Make evidence-based changes, keep the solution simple, and preserve the existing application unless a change is necessary to meet the acceptance criteria.
