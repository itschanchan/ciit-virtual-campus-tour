# Research: Fix glitch.png Image 404 on Vercel

## Decisions

### Decision: Place glitch.png at public/assets/glitch.png and reference it as /assets/glitch.png in src/index.css

**Rationale**: `glitch.png` is referenced in `src/index.css` (lines 145, 189, 254) as `url('glitch.png')`. Vite resolves this relative URL from the CSS file's location (`src/`), looking for `src/glitch.png`, which does not exist — the file lives at `src/assets/glitch.png` and `public/glitch.png`. Because the source asset cannot be resolved at build time, the deployed CSS ends up requesting `/assets/glitch.png` on Vercel, which returns 404.

Placing `glitch.png` at `public/assets/glitch.png` makes it available at `/assets/glitch.png` exactly (Vite serves `public/` at the site root without hashing), matching the reported 404 URL. Updating `src/index.css` to `url('/assets/glitch.png')` (3 references) makes the reference explicit and environment-independent, working in both local dev and Vercel production. This keeps the asset frontend-owned per Constitution Principle II and avoids Vite production hashing unpredictability.

**Alternatives considered**:
- Fix the relative URL to `url('../assets/glitch.png')`: rejected — Vite would process `src/assets/glitch.png` through its asset pipeline and hash the filename in production (e.g. `assets/glitch-<hash>.png`), so the runtime URL would not be the stable `/assets/glitch.png` and could still 404 or drift across deploys.
- Keep `glitch.png` at `public/glitch.png` (root): rejected — serves at `/glitch.png`, which does not match the `/assets/glitch.png` path that the CSS and reported error reference.
- Add a `vercel.json` rewrite for `/assets/glitch.png`: rejected — unnecessary when the asset can be placed directly at the correct path under `public/`; adds routing complexity for a static asset.

### Decision: No changes to vercel.json

**Rationale**: `public/` assets are served at the site root by Vite/Vercel by default. Placing `glitch.png` at `public/assets/glitch.png` serves it at `/assets/glitch.png` with no rewrite rule needed. `vercel.json` remains unchanged (currently only has `/admin` scoping from a separate feature).

## Open items

None.
