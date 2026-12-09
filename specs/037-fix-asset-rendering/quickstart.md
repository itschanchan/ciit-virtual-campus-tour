# Quickstart: Fix Asset Rendering Errors Validation

**Feature**: 037-fix-asset-rendering
**Date**: 2026-12-09

## Prerequisites

- Node.js LTS (via nvm)
- npm dependencies installed: `npm install` then `npm run setup`
- Vercel CLI installed: `npm i -g vercel`
- Vercel project linked: `vercel link`
- Git repository with current changes committed

## Local Development Validation

### 1. Start Development Servers
```bash
npm run dev
```
- Backend: http://localhost:3001 (or configured port)
- Frontend: http://localhost:5173 (Vite default)

### 2. Verify Panorama Loading
1. Open http://localhost:5173
2. Navigate to each floor via sidebar
3. Verify panoramic image loads without console errors
4. Check Network tab: tile requests to `/tiles/{sceneId}/...` return 200
5. Verify preview images load: `/tiles/{sceneId}/preview.jpg` returns 200

### 3. Verify Narration Playback
1. Click play button in floating menu (bottom center)
2. Verify audio plays within 2 seconds
3. Verify no "The narration could not be played" error appears
4. Test pause/resume/seek functionality
5. Test mute/unmute
6. Open transcript panel (document icon), verify transcript loads

### 4. Verify Console Cleanliness
1. Open DevTools Console
2. Filter: Errors, Warnings
3. Verify NO:
   - `[DIAG]` log entries
   - `onMouseWheel` unknown event handler warnings
   - CSP violations for inline scripts
   - 404 errors for tiles, preview, audio, transcripts
4. Acceptable: Third-party embed warnings (Airtable, Stripe cookies/CSP)

### 5. Run Tests
```bash
# Backend tests
npm --prefix apps/backend run test

# Frontend tests (when configured)
npm --prefix apps/frontend run test

# Lint
npm run lint
```

---

## Vercel Preview Deployment Validation

### 1. Deploy to Preview
```bash
vercel
```
- Note the preview URL (e.g., `https://ciit-virtual-campus-tour-<hash>.vercel.app`)

### 2. Validate on Preview URL
Repeat all steps from **Local Development Validation** on the preview URL.

### 3. Critical Checks on Preview
| Check | Expected Result |
|-------|-----------------|
| Panorama loads | 200 for all tile requests, no 404 |
| Preview images | 200 for `/tiles/{sceneId}/preview.jpg` |
| Narration audio | Plays on click, no error message |
| Transcript | Loads and displays |
| Console | No `[DIAG]`, no `onMouseWheel`, no app CSP violations |
| Mobile viewport | Responsive, touch controls work |

### 4. Test Across Viewports
- Desktop: 1920x1080
- Tablet: 768x1024 (iPad)
- Mobile: 375x667 (iPhone SE)

Use Chrome DevTools device toolbar.

---

## Vercel Production Deployment Validation

### 1. Deploy to Production
```bash
vercel --prod
```
- Note the production URL

### 2. Full Production Validation
Repeat all preview validation steps on production URL.

### 3. Performance Benchmarks (Production)
| Metric | Target | Measurement |
|--------|--------|-------------|
| Panorama initial load | < 5s | Page load → first meaningful paint |
| Narration start | < 2s | Play click → audio playing |
| Transcript load | < 1s | Transcript button click → content visible |

Use Lighthouse or Chrome Performance tab.

---

## Asset Verification Checklist

Run these checks on **both preview and production**:

### Panorama Tiles
```bash
# Test a sample tile URL
curl -I https://<deployment-url>/tiles/9-ug---5/4/u/7/7.jpg
# Expected: HTTP/2 200, content-type: image/jpeg
```

### Preview Images
```bash
curl -I https://<deployment-url>/tiles/9-ug---5/preview.jpg
# Expected: HTTP/2 200, content-type: image/jpeg
```

### Narration Audio
```bash
curl -I https://<deployment-url>/voice/CIIT_Glitch_Virtual_Campus_Recording_1.mp3
# Expected: HTTP/2 200, content-type: audio/mpeg
```

### Transcripts
```bash
curl -I https://<deployment-url>/transcripts/CIIT_Glitch_Virtual_Campus_Transcript_1.md
# Expected: HTTP/2 200, content-type: text/markdown
```

### Vendor Scripts
```bash
curl -I https://<deployment-url>/vendor/marzipano.js
# Expected: HTTP/2 200, content-type: application/javascript
```

---

## Regression Test Scenarios

### Scene Switching
1. Start at LG floor
2. Switch to UG floor via sidebar
3. Switch to 4F floor
4. Switch back to LG
5. Verify: No 404s, smooth transitions, sidebar syncs

### Narration Persistence
1. Play narration on LG floor
2. Pause at 30 seconds
3. Switch to UG floor
4. Switch back to LG
5. Verify: Narration resumes from 30 seconds (or restarts per floor)

### Transcript Scroll Persistence
1. Open transcript on LG floor
2. Scroll halfway down
3. Close transcript
4. Reopen transcript
5. Verify: Scroll position restored

### Mobile Sidebar Coverage
1. Open on mobile viewport (375px)
2. Open sidebar (hamburger menu)
3. Verify floating menu narration controls still accessible
4. Play narration with sidebar open
5. Verify audio continues playing

---

## Rollback Plan

If validation fails on production:
```bash
# Revert to previous deployment
vercel rollback <deployment-url>
```
Or redeploy previous known-good commit.

---

## Sign-Off Criteria

All checks must pass for **both preview and production**:

- [ ] Zero 404 errors for all panorama tiles and previews
- [ ] Zero 404 errors for all narration audio files
- [ ] Zero 404 errors for all transcript files
- [ ] Narration plays on first click (all floors, all viewports)
- [ ] No `[DIAG]` logs in console
- [ ] No `onMouseWheel` warnings
- [ ] No application-caused CSP violations
- [ ] Transcript loads and displays correctly
- [ ] Scene switching works without errors
- [ ] Mobile responsive layout functional
- [ ] All existing tests pass
- [ ] Lint passes

---

## References

- [Specification](spec.md)
- [Data Model](data-model.md)
- [Asset Path Contract](contracts/asset-path-contract.md)
- [Component Interfaces](contracts/component-interfaces.md)
- [Research Findings](research.md)