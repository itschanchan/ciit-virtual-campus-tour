# Asset Path Contract

**Feature**: 037-fix-asset-rendering
**Version**: 1.0.0
**Date**: 2026-12-09

## Overview

This contract defines the expected asset paths and URL structures for panoramic tiles, narration audio, transcripts, and vendor scripts deployed to Vercel. All paths are absolute from the domain root.

## Panorama Tile Assets

### Tile URL Template
```
Pattern: /tiles/{sceneId}/{z}/{f}/{y}/{x}.jpg

Parameters:
- sceneId: Scene identifier matching directory name (e.g., "9-ug---5", "13-4f---4")
- z: Zoom level (0-4 typically)
- f: Cube face (u=up, d=down, l=left, r=right, f=front, b=back) or 0-5
- y: Tile row index
- x: Tile column index
- format: Image format (jpg only for current deployment)

Example: /tiles/9-ug---5/4/u/7/7.jpg
```

### Preview Image
```
Pattern: /tiles/{sceneId}/preview.jpg

Example: /tiles/9-ug---5/preview.jpg
```

### Deployed Scene IDs (from public/tiles/)
| Scene ID | Floor | Description |
|----------|-------|-------------|
| 9-ug---5 | UG | Upperground Level |
| 13-4f---4 | 4F | Fourth Floor |
| 17-4f---12 | 4F | Fourth Floor |
| 21-4f---18 | 4F | Fourth Floor |
| 28-5m---2 | 5M | Fifth Mezzanine |
| 35-7f---2 | 7F | Seventh Floor |
| 36-7f---3 | 7F | Seventh Floor |
| 43-8f---3 | 8F | Eighth Floor |
| 48-9f---1 | 9F | Ninth Floor |

**Contract Requirement**: `catalog.json` location.panorama.tileUrlTemplate MUST use `/tiles/{sceneId}/{z}/{f}/{y}/{x}.jpg` format. `previewUrl` MUST use `/tiles/{sceneId}/preview.jpg`.

---

## Narration Audio Assets

### Audio Files
```
Pattern: /voice/{filename}.mp3

Deployed Files:
- /voice/CIIT_Glitch_Virtual_Campus_Recording_1.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_2.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_3.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_4.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_5.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_6.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_7.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_8.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_9.mp3
- /voice/CIIT_Glitch_Virtual_Campus_Recording_10.mp3
```

**Contract Requirement**: `narrationCatalog.json` entries' `audioSrc` MUST match deployed filenames exactly.

---

## Transcript Assets

### Transcript Files
```
Pattern: /transcripts/{filename}.md

Deployed Files:
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_1.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_2.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_3.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_4.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_5.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_6.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_7.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_8.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_9.md
- /transcripts/CIIT_Glitch_Virtual_Campus_Transcript_10.md
```

**Contract Requirement**: `narrationCatalog.json` entries' `transcriptSrc` MUST match deployed filenames exactly.

---

## Vendor Scripts

### Marzipano
```
Path: /vendor/marzipano.js
Loaded via: <script src="/vendor/marzipano.js"></script> in index.html
Global: window.Marzipano
```

### Bowser (browser detection)
```
Path: /vendor/bowser.min.js
Global: window.bowser
```

### Screenfull (fullscreen API)
```
Path: /vendor/screenfull.min.js
Global: window.screenfull
```

**Contract Requirement**: Vendor scripts MUST be loaded before React app initializes. `usePanoramaViewer` hook reads `window.Marzipano` lazily.

---

## Verification Checklist

- [ ] All scene IDs in catalog.json match deployed tile directories
- [ ] All tileUrlTemplate paths return 200 for sample tiles
- [ ] All previewUrl paths return 200
- [ ] All audioSrc paths return 200 with audio/mpeg content-type
- [ ] All transcriptSrc paths return 200 with text/markdown content-type
- [ ] Vendor scripts load without 404
- [ ] No mixed content (HTTP vs HTTPS) warnings