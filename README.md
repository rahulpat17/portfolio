# Gone Fishin' · Rahul Patel's interactive portfolio

An interactive 3D fishing scene on a northern Ontario lake. Click a fish: the angler casts, hooks and reels it in, and a page of the portfolio opens. There's also a plain, printable **Quick View** at `/quick/` that needs no WebGL.

| Fish | Section |
|---|---|
| Largemouth Bass | Experience |
| Northern Pike | Projects |
| Channel Catfish | About Me |
| Walleye | Contact |
| Lake Sturgeon | Resume · Portfolio · GitHub |

Ambient fish (carp, black crappie, bluegill, smallmouth bass, yellow perch, pumpkinseed) do a quick catch-and-release with an Ontario fish fact.

**Stack:** Vite · React 18 · TypeScript (strict) · three.js via @react-three/fiber + drei · @react-three/postprocessing · zustand · Framer Motion · Tailwind CSS v4 · Howler · Vitest · Playwright.

---

## Run, test, build

Requires Node 20+.

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # Vitest unit tests (state machine, sequence, rope, steering)
npm run test:e2e     # Playwright end-to-end tests (first run: npx playwright install chromium)
npm run lint         # ESLint (zero warnings allowed)
npm run typecheck    # tsc
npm run build        # type-check, build, and prerender Quick View into dist/
npm run preview      # serve dist/ at http://localhost:4173
```

Handy URL switches: `?tod=day|dusk|night` (force a time of day), `?q=low|medium` (force a quality tier), `?lite` (force the no-WebGL fallback).

---

## Editing content

**Everything you read on the site lives in [`src/content/portfolio.ts`](src/content/portfolio.ts).** No text is hard-coded in components, and empty fields are hidden automatically.

- **Profile:** name, links, resume path, summary, contact line.
- **Experience:** one object per role (bullets and tags).
- **Projects:** title, context, dates, hook, problem / approach / result, disciplines (these drive the filter chips), tools, images, links.
- **About Me:** `about.bio` (your own words), plus education and skills from the resume. Add `about.portrait` for a photo, or `about.interests` for an "Off the clock" list.
- **Repos:** 3–6 pinned GitHub repositories for the Sturgeon panel.

Other content files:

- [`src/content/sections.ts`](src/content/sections.ts): fish ↔ section mapping, panel titles, and the ambient fish facts.
- `public/resume.pdf`: the resume embedded and downloadable on the site. Replace it to update.
- `public/portfolio.pdf`: the engineering portfolio linked from the Sturgeon panel and Quick View.
- `public/images/projects/`: project photos (taken from the portfolio PDF).

## Optional model upgrades (GLB)

The fisherman and every fish are procedural by default, so a missing model never breaks the scene. To swap in real models:

1. Put the files in `public/models/` (fish go in `public/models/fish/`). Draco, Meshopt and KTX2 compression are supported.
2. List them in [`public/models/manifest.json`](public/models/manifest.json):

```json
{
  "fisherman": "fisherman.glb",
  "fish": { "northernPike": "fish/northernPike.glb", "largemouthBass": "fish/largemouthBass.glb" }
}
```

- **Fisherman:** a rigged GLB with clips named `idle`, `cast`, `reel`, `lift` and `release`. The rod attaches to a bone whose name matches `RightHand` / `hand_R`, and the fish is held at `LeftHand` / `hand_L`. Face the model down −Z, with its feet at the origin.
- **Fish:** the model faces +X. It's normalized to the species length automatically and gets the same underwater shading.

> The manifest is opt-in on purpose. Probing for files that don't exist would log 404 errors in the console.

## Contact form (optional)

Create a free [Formspree](https://formspree.io) form, then add its endpoint to `.env.local`:

```
VITE_FORMSPREE_ENDPOINT=https://formspree.io/f/xxxxxxx
```

Without it, the Contact panel shows the email (with a copy button), LinkedIn, and a mailto link.

## Audio

Sound is muted by default and loads only after you turn it on. The clips in `public/audio/` are synthesized by `npm run gen:audio`. Replace them with real recordings of the same names any time.

## SEO and social image

- Set `VITE_SITE_URL` in `.env` (for example `https://rahulpatel.dev`) so the canonical and Open Graph tags use absolute URLs, and update `public/sitemap.xml` and `public/robots.txt`.
- `npm run gen:og` (with `npm run dev` running) renders `public/og-image.jpg` (the lake at dusk) and the PNG favicons.

---

## Deploy

**Vercel:** import the repo. `vercel.json` already sets the build command and the `dist` output.

**Netlify:** build command `npm run build`, publish directory `dist`.

**GitHub Pages:** push to `main`. [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) lints, tests, builds with `BASE_PATH=/<repo>/` and deploys. In the repo settings, set Pages → Source → **GitHub Actions**. For a custom domain or a `<user>.github.io` repo, change `BASE_PATH` to `/`.

---

## Where things live

```
src/content/      portfolio.ts (single source of truth), sections.ts
src/state/        fishingMachine.ts (pure FSM), sequence.ts (cancellable catch timeline), clock.ts, store.ts, router.ts
src/scene/        Scene, Water, Sky, Lake, Shoreline, Dock, Vegetation, Ambience, Effects, PostFX, env/ presets
src/scene/fish/   species.ts (parametric bodies), fishGeometry.ts, fishTexture.ts, steering.ts, FishSchool.tsx
src/scene/fisherman/  Fisherman (procedural + GLB), poses.ts, ik.ts, RodAndLine.tsx, rope.ts (Verlet line)
src/ui/           Hud (header, controls, tackle box, catch log, toasts, hints), Panel, QuickView, Loader, sections/
src/audio/        Howler audio (lazy-loaded)
legacy/           the previous 2D pond site, kept for reference (not built)
content-source/   the source resume + portfolio PDFs (git-ignored)
```
