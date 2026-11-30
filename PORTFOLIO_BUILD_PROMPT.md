# Build Brief: "Gone Fishin'": A Fishing-Themed Interactive Portfolio

You are a senior creative front-end engineer and technical artist. Build a polished, production-quality personal portfolio website for an engineering student. The site is an interactive 3D fishing scene: the visitor watches a fisherman from a third-person view, clicks a fish, and the fisherman casts, hooks, and reels it in to open a section of the portfolio.

The result must feel professionally made: smooth (60fps on a mid-range laptop), free of glitches and console errors, accessible, responsive, and easy for the owner to update.

---

## 0. Source Content (read this first)

The owner's resume, portfolio, and LinkedIn export are in `./content-source/`. They may be PDF, DOCX, or text.

1. Read every file in `./content-source/` before writing any code.
2. Pull the content into one typed data file, `src/content/portfolio.ts`, which is the **single source of truth** for all text, links, dates, and images. No content may be hard-coded in components.
3. **Never invent facts.** If something is missing (for example a project link or a date), add a clearly marked `TODO:` placeholder and list every TODO in your final summary.
4. Write tight, recruiter-friendly copy: action verbs, measurable results, and the tech used. Keep the owner's meaning, and don't make up numbers.
5. If `./content-source/` is empty or missing, stop and ask for the files before building the content layer. Scene work can start in parallel.

Placeholders to fill from the source files: `[FULL NAME]`, `[DISCIPLINE, e.g. Mechanical Engineering]`, `[UNIVERSITY]`, `[GRAD YEAR]`, `[EMAIL]`, `[LINKEDIN URL]`, `[GITHUB URL]`, `[PORTFOLIO URL/PDF]`.

---

## 1. Tech Stack

- **Vite + React 18 + TypeScript** (strict mode)
- **Three.js via @react-three/fiber + @react-three/drei** for the 3D scene
- **@react-three/postprocessing** for light bloom, vignette, and depth of field during the catch. Keep it subtle.
- **zustand** for global state, and a small explicit **finite state machine** for the fishing interaction (see §5)
- **Framer Motion** for 2D UI (panels, toasts, toggles)
- **Tailwind CSS** for UI styling, with design tokens set up as CSS variables
- **Howler.js** for audio (optional, muted by default)
- **Vitest** for unit tests and **Playwright** for end-to-end tests
- ESLint and Prettier. The build must pass with zero TypeScript errors and zero lint errors.

Deploy target: a static site for Vercel, Netlify, or GitHub Pages. Include config for Vercel and a GitHub Pages workflow.

---

## 2. Scene and Art Direction

**Setting:** A clear northern Ontario lake on the Canadian Shield. Pink-grey granite outcrops, white pines and black spruce on the far shore, lily pads and cattails near the dock, a distant cottage, and a canoe pulled up on the rocks. Occasionally, a common loon floats by in the distance.

**Style:** Semi-realistic. Physically based materials, soft shadows, atmospheric fog, and believable water, but stylized enough to stay clean and readable. Avoid both low-poly toy looks and the uncanny valley.

**Camera:** Third-person, over the shoulder. The camera sits behind and slightly above the fisherman, who stands at the end of a weathered wooden dock in the lower-left third of the frame, looking out over the lake. Add a gentle camera breathing or sway when idle (very subtle, and turned off under reduced motion). During a cast, the camera eases toward the lure and then returns smoothly. Clamp all camera moves, and don't let the user orbit freely.

**Fisherman:** Plaid flannel jacket, ball cap, chest waders, and a tackle box and bucket beside him on the dock. Because he's seen mostly from behind, the silhouette and clothing matter more than the face.
- Build an asset pipeline that loads a rigged GLB (`/public/models/fisherman.glb`) if present, using animation clips named `idle`, `cast`, `reel`, `lift`, and `release`.
- **Fallback (required, and must look good):** a procedurally built fisherman made of shaped meshes, with procedural bone or transform animation. Never ship a scene that breaks because a model file is missing.
- **Idle behaviour:** breathing, weight shifts, an occasional hat adjustment, and an occasional glance across the lake.

**Water (key visual):** It must be clear enough that fish are visible under the surface.
- Use a custom water shader with gentle surface normals or waves, Fresnel reflection of the sky, refraction, depth-based colour absorption (tea-green to deep blue-green), and animated caustics on the lakebed (sand, rocks, sunken logs, weeds).
- Fish must remain readable through the water in all three times of day.
- Add surface ripples where fish rise, and splash particles plus a ring ripple wherever the lure lands or a fish breaks the surface.

---

## 3. The Fish

### Section fish (clickable): exact mapping

| Fish | Section | Personality / behaviour |
|---|---|---|
| **Largemouth Bass** | Experience | Confident; cruises near cover (lily pads, logs) |
| **Northern Pike** | Projects | Long and sleek; hovers motionless, then darts in fast bursts |
| **Channel Catfish** | About Me | Slow, near the bottom, barbels trailing |
| **Walleye** | Contact | Schools loosely in mid-depth; glassy reflective eyes; brighter at dusk and night |
| **Lake Sturgeon** | Resume / Portfolio / GitHub | Largest and slowest; ancient look, with bony scutes and a shark-like tail |

### Ambient fish (not sections), all Ontario freshwater species

Common carp, black crappie, bluegill, smallmouth bass, plus yellow perch and pumpkinseed for variety. Use 12–20 on desktop and 6–10 on mobile, with instanced rendering where possible.

**Easter egg:** clicking an ambient fish triggers a quick catch-and-release (shorter animation) and a small toast with a one-line Ontario fish fact, e.g. *"Pumpkinseed: often mistaken for bluegill; look for the red spot on the ear flap."* This must never open a panel.

### Fish rendering

- Build an asset pipeline for optional GLB fish (`/public/models/fish/<species>.glb`). If a model is missing, fall back to **procedural fish**: a parametric body profile per species (length, body depth, head shape, fin layout, tail type) and a procedurally painted texture for species-accurate markings:
  - **Largemouth bass:** dark broken lateral band, olive back, jaw extending past the eye
  - **Northern pike:** duckbill snout, light bean-shaped spots on olive green
  - **Channel catfish:** smooth blue-grey skin, barbels, forked tail
  - **Walleye:** golden olive, white tip on the lower tail lobe, large reflective eyes
  - **Lake sturgeon:** grey-brown, rows of scutes, underslung mouth with barbels, heterocercal tail
  - **Ambient species:** recognisable at a glance (crappie speckles, bluegill dark ear flap, carp scales and barbels, perch vertical bars, smallmouth bronze bars, pumpkinseed orange and blue)
- Animate swimming with a **vertex shader** (a travelling sine wave whose amplitude grows toward the tail, with speed-linked frequency). Fins flutter independently.

### Swimming behaviour

- Use lightweight steering (wander, separation, boundary avoidance, obstacle avoidance) inside a bounded volume. Fish turn smoothly and never snap, flip, or pass through each other or the scenery.
- **Section fish stay in a defined "clickable zone"** in the middle distance: never too deep, too far, or off-screen. Each section fish is about 15–30% larger than ambient fish of a similar species.
- Occasionally (every 30–60s) a bass or pike breaks the surface with a splash. This is purely ambient.

### Discoverability (critical for UX)

Section fish need a subtle visual cue: a faint pulsing light ring or soft shimmer on the water above them. It should be visible but not tacky, and tuned for each time of day.

**On hover:**
- The fish slows to a gentle hover and turns slightly toward the camera.
- A gentle outline or rim light appears.
- A small label appears, e.g. **"Northern Pike · Projects"**.
- The cursor becomes a custom fishing-hook cursor.

**Clicking:**
- Use enlarged, invisible hitboxes for raycasting. Moving fish are hard to click, especially on touch screens, so mobile hitboxes should be even larger.

---

## 4. Core Interaction: Cast → Hook → Reel → Panel

When a section fish is clicked:

1. **Lock target:** the fish stops wandering and holds position, drifting slightly. Other fish move gently away.
2. **Cast (~0.9s):** The fisherman plays the cast animation and the rod loads and bends. The lure flies in a smooth arc (a Bézier curve or simple projectile path) and lands just ahead of the fish, with a splash and ripple.
3. **Hook (~0.4s):** The fish strikes, the rod tip jerks, and a splash appears with a short camera nudge.
4. **Reel (~1.4s):** The fish fights (side-to-side thrashing, line tension), then is pulled toward the dock as the reel spins. The line is a **simulated rope** (Verlet or a tension-driven catenary) attached to the rod tip and the fish's mouth. It must never stretch, jitter, or clip through the dock.
5. **Land (~0.5s):** The fisherman lifts the fish briefly into view (a hero moment with a light depth-of-field blur on the background).
6. **Panel opens:** a smooth transition (a ripple or water-splash wipe into the panel), with the fish's illustration in the panel header.

**Total time is about 3.5s on the first catch of each fish.** For repeat catches, compress to about 1.5s. At any point during the sequence, clicking, tapping, or pressing Space/Enter **skips** straight to the panel. Show a tiny "Click to skip" hint during the animation.

**Closing the panel** (✕ button, Esc key, clicking the backdrop, or browser back):
- The panel closes.
- The fisherman plays a **release** animation: the fish is lowered into the water and swims off with a tail-flick splash.
- The fish then rejoins the school.
- Focus returns to where it was before.

---

## 5. State Management (no glitches)

Drive the interaction with an explicit finite state machine. Don't use ad-hoc booleans.

`idle → targeting → casting → hooked → reeling → landed → panelOpen → releasing → idle`

**Rules:**
- Clicks on fish are ignored in any state other than `idle`, except the skip action.
- Changing the time of day, resizing the window, or hiding the tab mid-animation must never break the sequence.
- Clamp the frame delta when the tab regains focus so nothing teleports.
- Pause rendering when the tab is hidden.
- Each animation step resolves through promises or timelines that can be cancelled. Skipping or closing cancels any pending steps cleanly.
- Write Vitest unit tests covering every transition, including rapid double-clicks, skipping, closing during release, and deep-link entry.

---

## 6. Content Panels

Panels sit on top of the scene. The scene stays softly visible behind them, blurred and dimmed, with rendering throttled. On desktop, use a centred card (max about 880px wide, max 85vh, scrolling inside). On mobile, use a **bottom sheet** you can swipe down to close.

**Visual language:** an angler's **field journal / catch log**. Use a subtle paper texture and the header layout below, but **typography and readability come first**: plenty of whitespace, a clear hierarchy, and WCAG AA contrast.

**Header:** the species illustration, the species name in a serif display font, the section title, and a fun "catch data" line, e.g. *"Caught at dusk · Northern Pike · 4 projects landed"*.

**Section contents:**
- **Experience (Bass):** a timeline with role, organisation, dates, location, 3–4 results-focused bullets, and tech tags.
- **Projects (Pike):** a filterable card grid (filter by discipline or tech tag). Each card has a thumbnail, title, a one-line hook, the problem, approach, and result, the tools used, and links (GitHub, demo, report). Clicking a card expands it with an image gallery and lightbox.
- **About Me (Catfish):** a portrait slot, a short bio, education (degree, school, grad year, relevant coursework), a skills matrix grouped by category (CAD/simulation, programming, hardware, and so on), and interests. A nod to fishing here is welcome.
- **Contact (Walleye):**
  - email with a copy-to-clipboard button and a "Copied!" confirmation
  - LinkedIn and GitHub buttons
  - an optional contact form using Formspree (endpoint read from an env var), with validation, loading, success, and error states, and a spam honeypot
  - a mailto link as a fallback
- **Resume / Portfolio / GitHub (Sturgeon):**
  - an embedded PDF resume preview with a download button
  - a link to the portfolio PDF or site
  - a GitHub profile card with 3–6 pinned repositories, pulled from `portfolio.ts` rather than the live GitHub API, so there are no rate-limit failures

---

## 7. Day / Dusk / Night Toggle

Use a segmented control (☀ Day · 🌅 Dusk · 🌙 Night) in the top-right corner.

- **Default:** based on the visitor's local time. Once the visitor picks a mode, save it to `localStorage`.
- Each preset defines the sun or moon position and colour, sky shader parameters, hemisphere and ambient light, fog colour and density, water tint and reflectivity, bloom strength, and the UI colour tokens.
- **Transitions tween every parameter over about 1.5s.** Never snap. Toggling rapidly must retarget the tween smoothly.

**Per-mode extras:**
- **Day:** crisp blue sky, puffy clouds, sun glints on the water, dragonflies near the cattails.
- **Dusk:** orange-pink gradient sky, low mist on the water, long shadows, walleye become more active, and a loon call (if audio is on).
- **Night:** a starfield, a moon with a shimmering reflection path on the water, a warm lantern glowing on the dock (with real light falloff on the fisherman), fireflies along the shore, and a very faint aurora borealis (subtle and optional). Fish stay readable through moonlight and the lantern pool, and section-fish cues glow slightly more.

The UI theme (panels, controls) follows the mode. The journal paper warms at dusk and dims at night.

---

## 8. Global UI / UX Enhancements

- **Top-left:** `[FULL NAME]` with a subtitle `[DISCIPLINE] · [UNIVERSITY]`.
- **Top-right:** the time-of-day toggle, a sound toggle (muted by default), and a **"Quick View"** button.
- **Quick View (important for recruiters):** opens a clean, scrollable, plain-HTML version of the whole portfolio with no animation. It's printable and works without WebGL. It also serves as the fallback if WebGL isn't available or the device is too weak.
- **Tackle Box nav:** a small tackle-box icon at the bottom left opens a menu listing all five sections with their fish icons. Picking one triggers the catch sequence for that fish. This is the keyboard and screen-reader path into the content.
- **Catch Log:** a subtle progress indicator at the bottom ("3 / 5 species caught"). Catching all five triggers a tasteful one-time toast: *"Daily limit reached. Thanks for exploring!"*, with links to download the resume or get in touch.
- **First-visit onboarding:** after loading, show a gentle hint: *"Click a fish to cast your line"* with a pulsing hook icon pointing toward the nearest section fish. Dismiss it on the first interaction and don't show it again.
- **Loading screen:** themed ("Rigging the line…") with a real progress bar driven by asset loading. Fade smoothly into the scene, and don't let the scene flash in unstyled.
- **Deep links:** each section has a URL hash (`#/experience`, `#/projects`, `#/about`, `#/contact`, `#/resume`). Visiting a deep link opens that panel directly (a short version of the catch is fine). Browser back and forward open and close panels correctly.
- **Audio (opt-in):** lake ambience, reel clicks, splashes, and loons at dusk and night. Start sounds only after a user gesture, crossfade them, and store the preference.

---

## 9. Accessibility (non-negotiable)

- `prefers-reduced-motion`: skip the cast and reel (fade straight to the panel), turn off camera sway and screen shake, and keep fish movement slow.
- Make everything usable with the keyboard alone: Tab order, visible focus rings, Enter/Space to activate, Esc to close. Panels are dialogs (`role="dialog"`, `aria-modal`, labelled), trap focus while open, and return it on close.
- A hidden DOM layer mirrors the section fish as real `<button>`s with descriptive labels, so screen readers and keyboard users can reach every section. All panel content is real, semantic HTML (never text drawn on the canvas).
- Colour contrast meets WCAG AA in all three modes. Every image has alt text.

---

## 10. Responsive and Performance

- Fully responsive from 360px up to ultrawide. In portrait orientation on mobile, reframe the camera (pull back, raise the camera, move the dock lower) so the fisherman and the clickable zone both fit.
- Cap device pixel ratio at 2 (1.5 on mobile). Use drei's `PerformanceMonitor` / `AdaptiveDpr` to lower quality automatically: fewer ambient fish, simpler water, no depth of field.
- Use instanced meshes for ambient fish and compressed textures (KTX2/Basis) where assets exist, and Draco or Meshopt compression for GLBs.
- Code-split the panels and Quick View. Lazy-load images, and keep the initial JS bundle lean.
- Dispose of geometries, materials, and textures on unmount. There must be no memory growth after 20 open/close cycles.
- **Targets:** a steady 60fps on a mid-range laptop, 30fps or more on a mid-range phone, and a Lighthouse score of 90+ for Accessibility, Best Practices, and SEO on the Quick View route.

---

## 11. SEO and Metadata

Include:
- a descriptive `<title>` and meta description
- Open Graph and Twitter card tags, with a generated OG image of the scene at dusk
- favicon set (a hook or fish icon)
- `robots.txt` and `sitemap.xml`
- JSON-LD `Person` schema

Panel content should be present in the DOM or Quick View, so crawlers can index it.

---

## 12. Design Tokens

- **Typography:** a characterful serif for headings (e.g. Fraunces), a clean sans for body and UI (e.g. Inter), and a monospace for tech tags (e.g. JetBrains Mono). Self-host the fonts and use `font-display: swap`.
- **Palette:**
  - each time of day gets its own token set
  - base colours drawn from the scene: lake teal, pine green, granite, birch white, and plaid red as an accent
- Use a consistent spacing scale, border radius, and shadow tokens. The UI should feel calm and premium: think outdoor-brand catalogue, not a cartoon game.

---

## 13. Project Structure (suggested)

```
src/
  content/portfolio.ts        # single source of truth
  scene/                      # Canvas, Lake, Water, Sky, Dock, Shoreline, Lighting presets
  scene/fish/                 # FishFactory (procedural + GLB), species configs, swim shader, steering
  scene/fisherman/            # Fisherman (GLB + procedural fallback), RodAndLine (rope sim)
  state/                      # fishingMachine.ts, store.ts (zustand)
  ui/                         # Panels, Toggle, TackleBox, CatchLog, Toasts, Loader, QuickView, Cursor
  ui/sections/                # Experience, Projects, About, Contact, Resume
  audio/
  styles/
public/models/  public/textures/  public/audio/  public/resume.pdf
content-source/               # owner's resume/portfolio/LinkedIn (input only)
```

---

## 14. Working Process

1. **Plan:** read `content-source/`, then present a short build plan and the extracted content outline before writing much code.
2. **Phase 1:** scene skeleton: lake, dock, sky, camera, lighting presets and the time-of-day toggle, with the procedural fisherman idling.
3. **Phase 2:** procedural fish, the swim shader, steering, hover and click detection, discoverability cues.
4. **Phase 3:** the state machine, cast/hook/reel/land/release animations, the rope line, and skip.
5. **Phase 4:** panels and all section content, Quick View, Tackle Box nav, Catch Log, deep links.
6. **Phase 5:** accessibility, responsiveness, performance tuning, audio, SEO.
7. **Phase 6: QA.** Run the dev server and test in a browser.
   - Playwright end-to-end tests:
     - each section opens through a fish click, the Tackle Box, and its deep link
     - Esc and back close panels
     - toggling the time of day mid-animation doesn't break anything
     - rapid clicking doesn't break anything
     - reduced motion and Quick View work
     - mobile viewport works
   - Zero console errors or warnings.
   - Zero TypeScript and lint errors.
   - `npm run build` succeeds.

After each phase, run the app, check it visually, and fix issues before moving on.

---

## 15. Definition of Done

- [ ] All five section fish open the correct panel, with smooth cast → reel → land → release.
- [ ] Ambient fish (carp, crappie, bluegill, smallmouth bass, perch, pumpkinseed) swim naturally, and give catch-and-release fact toasts.
- [ ] The Day/Dusk/Night toggle tweens smoothly and persists, and every mode is readable.
- [ ] No glitches: no double-casts, no stuck states, no line jitter, no fish clipping, no teleporting after the tab regains focus.
- [ ] Quick View and the no-WebGL fallback work. The site is fully usable by keyboard and screen reader, and reduced motion is respected.
- [ ] The site is responsive on phone, tablet, and desktop, and meets the performance targets.
- [ ] All content comes from `portfolio.ts`, sourced from the owner's documents, with all TODOs listed.
- [ ] Tests pass, the build succeeds, the site is deploy-ready, and there's a README explaining how to edit content, swap in GLB models, and deploy.

In the final summary, list: what was built, any TODO placeholders that need the owner's input, optional asset upgrades (e.g. dropping in rigged GLB models for a more realistic fisherman and fish), and how to run, test, and deploy.
