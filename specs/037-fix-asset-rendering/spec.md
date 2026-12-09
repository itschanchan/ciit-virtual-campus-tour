# Feature Specification: Fix Asset Rendering Errors

**Feature Branch**: `037-fix-asset-rendering`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Read and analyze @docs/prompts/debugging-prompts/asset_rendering_error.md carefully before planning. Fix the asset rendering errors for panoramic images and voice-over narration that occur when deployed to Vercel. The panorama and narration don't view, and the error message in Floating Menu bar triggered 'The narration could not be played. Open the transcript to read it instead.' Remove the [DIAG] logs and simplify the rendering of panorama images and voice overs to avoid these errors."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visitor views panoramic images on all deployment environments (Priority: P1)

A visitor opens the virtual campus tour on any device (desktop, tablet, mobile) and on any deployment environment (local development, Vercel preview, Vercel production). The panoramic 360-degree images load and display correctly without 404 errors for tiles or preview images.

**Why this priority**: The core value of the virtual tour is the panoramic view. If panoramas fail to load on production deployments, the primary feature is broken for all visitors.

**Independent Test**: Deploy to Vercel preview and production environments. Open the tour on desktop, tablet, and mobile viewports. Navigate between different floor locations. Verify panoramic images load without console errors, tiles render progressively, and scene switching works smoothly.

**Acceptance Scenarios**:

1. **Given** the virtual tour is deployed to Vercel production, **When** a visitor opens any location, **Then** the panoramic image loads within 5 seconds on a typical broadband connection.
2. **Given** a visitor switches between floor locations, **When** the scene changes, **Then** the new panorama loads without 404 errors for tiles or preview images.
3. **Given** the tour is viewed on mobile viewport, **When** the visitor pans and zooms, **Then** the panorama responds smoothly without texture loading errors.

---

### User Story 2 - Visitor hears narration audio on all deployment environments (Priority: P1)

A visitor opens the virtual campus tour and plays the narration audio for any floor. The audio plays correctly without the "The narration could not be played" error, and the transcript fallback is only shown when audio truly cannot be played (not due to deployment issues).

**Why this priority**: Narration is a key accessibility and engagement feature. The "could not be played" error incorrectly appears due to deployment configuration issues, not actual browser playback restrictions.

**Independent Test**: Deploy to Vercel preview and production. Open the tour, click the play button in the floating menu for each floor. Verify audio plays without the error message. Test on desktop, tablet, and mobile browsers including Safari (which has stricter autoplay policies).

**Acceptance Scenarios**:

1. **Given** the virtual tour is deployed to Vercel production, **When** a visitor clicks the play narration button, **Then** the audio begins playing within 2 seconds without showing the error message.
2. **Given** narration audio is playing, **When** the visitor pauses and resumes, **Then** playback continues from the correct position.
3. **Given** a visitor uses a browser with strict autoplay policy (Safari), **When** they click play, **Then** audio starts (user gesture satisfies autoplay policy) and no error message appears.
4. **Given** the transcript button is clicked, **When** the transcript panel opens, **Then** the transcript loads and displays correctly as a fallback.

---

### User Story 3 - Console is free of deployment-related errors and warnings (Priority: P2)

A developer or visitor opens browser DevTools on any deployment environment. The console shows no errors related to asset loading, cookie partitioning, CSP violations, or invalid event handlers that stem from the application code (third-party embed warnings are acceptable).

**Why this priority**: Console errors erode confidence in the application, make debugging real issues harder, and some errors (like CSP violations) can actually block functionality.

**Independent Test**: Open the deployed tour on Vercel production. Open DevTools Console. Navigate through all floors, play/pause narration, open transcript, open map, open gallery. Verify no application-caused errors appear.

**Acceptance Scenarios**:

1. **Given** the tour is loaded on Vercel production, **When** the page initializes, **Then** no `onMouseWheel` unknown event handler warnings appear.
2. **Given** the tour loads, **When** panoramic tiles are requested, **Then** no 404 errors for preview.jpg or tile images appear.
3. **Given** the tour loads, **When** the page renders, **Then** no CSP violations for inline scripts from the application code appear.
4. **Given** the tour loads, **When** the page renders, **Then** no `[DIAG]` diagnostic log entries appear in production console.

---

### User Story 4 - Cookie and storage warnings are minimized (Priority: P3)

A visitor opens the tour on a browser with strict privacy settings (Enhanced Tracking Protection, Partitioned Cookies). The application does not trigger warnings about foreign cookies missing the Partitioned attribute for first-party assets.

**Why this priority**: While third-party embeds (Airtable, Stripe) will always generate some cookie warnings, the application's own assets should not contribute to these warnings.

**Independent Test**: Open the tour in Firefox with Enhanced Tracking Protection strict mode, or Chrome with Partitioned Cookies enabled. Verify console shows only third-party embed warnings, not warnings for the application's own tile images, audio files, or transcripts.

**Acceptance Scenarios**:

1. **Given** the tour loads with strict privacy settings, **When** panoramic tiles are requested, **Then** no cookie partitioning warnings for first-party tile assets appear.
2. **Given** the tour loads, **When** narration audio is requested, **Then** no cookie partitioning warnings for first-party audio assets appear.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The panoramic image tile loading MUST work correctly on Vercel deployments without 404 errors for preview images or tile files.
- **FR-002**: The narration audio playback MUST work on Vercel deployments without showing the "could not be played" error when the browser supports audio playback and user interaction has occurred.
- **FR-003**: The application MUST NOT output `[DIAG]` diagnostic log entries in production builds (Vercel deployments).
- **FR-004**: The application MUST NOT use the non-standard `onMouseWheel` event handler; it MUST use the standard `onWheel` handler instead.
- **FR-005**: The tile source configuration MUST correctly resolve tile URLs for all scenes on Vercel, including the preview image URL.
- **FR-006**: The narration audio element MUST have proper `preload` and `src` attributes that work with Vercel's static file serving.
- **FR-007**: The Content Security Policy (if configured) MUST allow the application's own inline scripts or the application MUST NOT use inline scripts that violate CSP.
- **FR-008**: The panorama viewer initialization MUST handle cases where Marzipano global is not yet available without throwing unhandled errors.
- **FR-009**: The transcript loading MUST work on Vercel deployments without CORS or path resolution errors.
- **FR-010**: The application MUST gracefully handle missing panorama tiles or audio files by showing appropriate user-facing messages (not console errors).

### Key Entities *(include if feature involves data)*

- **Panorama Scene**: A 360-degree view composed of cube map tiles at multiple zoom levels, with a preview image for fast initial display.
- **Narration Entry**: An audio file (MP3) and associated transcript (Markdown) linked to a specific floor or scene.
- **Tile Source**: The Marzipano ImageUrlSource configuration that defines how tile URLs are constructed and loaded.
- **Diagnostic Logger**: A development-only utility that emits structured logs for debugging panorama rendering.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Zero 404 errors for panorama tile images and preview images on Vercel production deployment across all floor locations.
- **SC-002**: Narration audio plays successfully on first user interaction (play button click) on Vercel production in Chrome, Firefox, Safari, and Edge on desktop and mobile.
- **SC-003**: Zero `[DIAG]` log entries appear in browser console on Vercel production deployment.
- **SC-004**: Zero `onMouseWheel` unknown event handler warnings in browser console on any deployment.
- **SC-005**: Zero application-caused CSP violations in browser console on Vercel production deployment.
- **SC-006**: Panorama initial view loads within 5 seconds on typical broadband (measured from page load to first meaningful paint of panorama).
- **SC-007**: Narration audio starts playing within 2 seconds of play button click on typical broadband.
- **SC-008**: Transcript loads and displays within 1 second of transcript button click.

---

## Assumptions

- The tile images and audio files are correctly deployed to Vercel's static asset serving (under `/tiles/` and `/voice/` paths).
- The `catalog.json` and `narrationCatalog.json` correctly reference the deployed asset paths.
- Vercel's default CSP (if any) allows same-origin scripts, styles, and media.
- The Marzipano vendor script loads correctly from `/vendor/marzipano.js` on Vercel.
- Third-party embeds (Airtable, Stripe) will continue to generate their own cookie/CSP warnings; these are out of scope for this fix.
- The `detectBestFormat` function in `tileSourceFactory.js` correctly falls back to JPEG when AVIF/WebP are not supported.
- The project uses Vite for building, which handles asset hashing and path resolution for production deployments.
- No backend changes are required; this is purely a frontend asset delivery and rendering fix.

---

## Clarifications

### Session 2026-12-09

- Q: Should the `[DIAG]` logs be completely removed or just disabled in production? → A: The diagnostics.js already checks `import.meta.env.DEV`, so logs only appear in development. The issue may be that `import.meta.env.DEV` is not correctly evaluated in the Vercel build. Need to verify the build configuration ensures production builds don't include diagnostic code.
- Q: The 404 for `/tiles/0-lg---1/preview.jpg` - is this scene ID (`0-lg---1`) present in the current catalog? → A: Need to verify the scene IDs in catalog.json match the deployed tile directories. The catalog shows placeholder SVGs but the deployed tiles use JPEG with different scene IDs (e.g., `9-ug---5`, `13-4f---4`).
- Q: Should the `onMouseWheel` fix be applied in Marzipano.jsx (vendor code) or in the React components? → A: The error trace shows it's in the vendor bundle (`vendor-react-CV-5K_Fh.js`), likely from Marzipano's internal code. Since Marzipano is a vendor script, we may need to use a patched version or ensure the vendor script is the latest version.
- Q: Are the CSP violations from the application's own inline scripts or from third-party embeds? → A: The error mentions `sandbox eval code` which suggests it might be from a third-party iframe (Airtable/Stripe). Need to verify if the application itself uses any inline scripts that would violate `script-src 'self'`.