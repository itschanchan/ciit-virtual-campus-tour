# Asset Rendering Error

This file documents all of the rendering error of assets in the web application.

## Error Rendering of Panoramic Images and Voice-over.

**Issue**: When I deployed the latest commit to the `develop` and `main` branch in Vercel, the panorama and narration don't view, and the error message in Floating Menu bar triggered "The narration could not be played. Open the transcript to read it instead."

## Error Reports

These are the errors reported in the browser DevTools console on the deployed Vercel preview. They are organized by category with explanations.

---

### 1. Asset Loading Failures (Root Cause)

| Error | Explanation |
|-------|-------------|
| `GET https://.../tiles/0-lg---1/preview.jpg [HTTP/2 404]` | **Primary symptom.** The panorama preview image returns 404 because `.vercelignore` excluded `apps/frontend/public/tiles/**` from the Vercel build. The file exists locally but was never deployed. |
| `GET /voice/...mp3` (implied by audio `onError`) | **Primary symptom.** Narration MP3s return 404 for the same reason: `.vercelignore` excluded `apps/frontend/public/voice/**`. The audio element's `onError` fires, setting narration status to `error`, which triggers the Floating Menu message: *"The narration could not be played. Open the transcript to read it instead."* |

---

### 2. Third-Party Embed Issues (Airtable / Stripe / Vercel Live)

*These come from the feedback form iframe (`https://airtable.com/embed/...`) and its dependencies. They are **not** caused by application code and cannot be fixed without removing or replacing the embed.*

| Error | Explanation |
|-------|-------------|
| `Partitioned cookie or storage access was provided to "https://vercel.live/..."` | Vercel's live-reload/feedback snippet runs in a third-party iframe context. Modern browsers partition storage for cross-site iframes. Informational only. |
| **7 Cookie warnings** (`AWSALBTG`, `AWSALBTGCORS`, `brw`, `brwConsent`, `login-status-p`, `__Host-airtable-session`, `__Host-airtable-session.sig`) | Airtable sets cookies without the `Partitioned` attribute. In browsers with CHIPS / Storage Partitioning enabled, these cookies will be rejected in third-party contexts. Airtable must fix this; the application cannot. |
| `Permissions Policy: Skipping unsupported feature name "clipboard-write"` | The Airtable embed requests `clipboard-write` permission via the iframe `allow` attribute. The browser doesn't recognize it (or the policy is deprecated). Harmless. |
| `Content-Security-Policy: blocked an inline script (script-src-elem)` | Airtable/Stripe inject inline scripts that violate the page's CSP `script-src 'self'`. The CSP is correct; the third-party scripts are non-compliant. |
| `Partitioned cookie or storage access was provided to "https://js.stripe.com/..."` | Stripe's fraud-detection iframe (`m-outer-...html`) also runs in a partitioned context. Informational. |
| `The resource at "https://m.stripe.network/inner.html" was blocked because Enhanced Tracking Protection is enabled` | Firefox's ETP Strict / Chrome's Partitioned Cookies blocks Stripe's inner iframe. This is expected behavior for third-party trackers. |

---

### 3. Application Code Warnings (Fixed / Harmless)

| Error | Explanation |
|-------|-------------|
| `Unknown event handler property "onMouseWheel". It will be ignored.` | React 17+ warns about non-standard event handler props. The deployed bundle contained this from `FeedbackDialog.jsx` (formerly `onMouseWheel={() => {}}` on the Airtable iframe). **Fixed locally** by changing to `onWheel={() => {}}`. Will disappear on next deploy. |
| `Source map error: request failed with status 404` (Airtable chunks) | Browser DevTools tries to fetch source maps for Airtable's minified JS (`chunk-IKP2KCTC.js`, `chunk-VGT6VBKM.js`). Airtable doesn't publish `.map` files. Harmless — only affects debugging. |

---

### Summary: What Was Actually Broken

| Symptom | Cause | Status |
|---------|-------|--------|
| Panorama blank / tiles 404 | `.vercelignore` excluded `public/tiles/**` | **Fixed** (removed exclusion) |
| Narration "could not be played" | `.vercelignore` excluded `public/voice/**` | **Fixed** (removed exclusion) |
| `onMouseWheel` warning | Legacy prop in `FeedbackDialog.jsx` | **Fixed** (changed to `onWheel`) |
| All other console noise | Third-party embeds (Airtable, Stripe, Vercel Live) | **Out of scope** — cannot fix without removing embeds |

The asset 404s were the only application-caused errors. All third-party noise is informational and does not affect functionality.

---

## Root Cause

`.vercelignore` excluded the panorama tiles and the narration audio:

```text
apps/frontend/public/tiles/**
apps/frontend/public/voice/**
```

Vercel honours `.vercelignore`, so the build container never received those files and the deployed site returned `404` for every tile and MP3. That produced both symptoms:

- `GET /tiles/0-lg---1/preview.jpg` → `404` → panorama stayed blank.
- `GET /voice/...mp3` → `404` → audio `onError` → "The narration could not be played."

The application paths were already correct (`/tiles/{sceneId}/...` and `/voice/...`). No rendering code was broken.

## Solution

- Removed the `tiles` and `voice` exclusions from `.vercelignore` so the assets deploy with the frontend.
- Kept the existing tile and audio rendering code unchanged.

## Verification

- `npm run build` copies 27,594 tile files, 10 MP3s, and 10 transcripts into `dist/`.
- Every `data.js` scene ID has a matching `public/tiles/<sceneId>/` directory.
- `dist/assets/*.js` contains no `[DIAG]` strings (`import.meta.env.DEV` strips them from production).
- `index.html` has no inline scripts.
- The remaining console noise comes from third-party embeds (Airtable, Stripe, `vercel.live`), not from this application.

## Notes

- Panorama tiles and voice-over are first-party assets. Do not add them back to `.vercelignore`; only remove them if they are first moved to a CDN and the paths are updated.
- Deployment is heavier because the asset tree ships with the site. This is accepted.
- Git deployments have no output-file limit. If you deploy with the Vercel CLI instead, use `vercel --archive=tgz`; the CLI caps source uploads at 15,000 files.

---

## Rules

1. Ask for possible conflicts first before planning, and recommend answers.
2. Update this documentation in simplest structure after implementiation.