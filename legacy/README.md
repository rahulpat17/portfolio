# Rahul — Pond Portfolio

A single-page portfolio with a hand-drawn dusk-pond landing scene. A fisherman
sits on the shoreline; the four sections are fish resting in the water while a
school of smaller fish swims around them. Click a fish → the fisherman reels it
in → a pop-up shows that section's content.

| Fish              | Section      |
|-------------------|--------------|
| Largemouth Bass   | About Me     |
| Northern Pike     | Experiences  |
| Walleye           | Projects     |
| Lake Sturgeon     | Connect      |

## Fill in your content

Everything you edit lives in **`js/content.js`** — one block per fish. For each
section set `title`, an optional `photo`, and the `body` HTML. Ready-made
snippets (timeline, project cards, chips, links) are already in there as
examples; replace the placeholder text.

## Add photos

Drop image files into **`assets/photos/`** and point to them from
`js/content.js`, e.g.

```js
about: {
  ...
  photo: "assets/photos/me.jpg",
  ...
}
```

## Run it locally

It's plain HTML/CSS/JS — no build step. Any static server works:

```bash
# from inside "Portfolio Website"
python -m http.server 4321
# then open http://localhost:4321
```

(You can also just double-click `index.html`, though a server is more reliable
for loading local images.)

## Where things live

- `index.html` — the scene markup (sky, water, fisherman, layers, modal).
- `css/styles.css` — all styling + animations; theme colors are CSS variables at the top.
- `js/main.js` — fish artwork, the ambient school, and the reel-in interaction.
- `js/content.js` — **your content** (the only file you normally edit).

## Tweaking the scene

- Fish positions/sizes: the `FISH` array at the top of `js/main.js`.
- Fisherman rod-tip / where fish get reeled to: `ROD_TIP` and `LANDING` in `js/main.js`.
- Sky/water/sunset colors: the `<linearGradient>` defs in `index.html` and the
  `#scene-wrap` background gradient in `css/styles.css`.
- On wide screens the scene is full-bleed; on narrow/portrait screens it fits
  the whole picture (letterboxed against a matching gradient) so nothing is cut
  off. That switch is `frameScene()` in `js/main.js`.
