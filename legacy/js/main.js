/* ============================================================================
   THE POND — rendering + interaction  (third-person composition)
   ========================================================================== */
const SVGNS = "http://www.w3.org/2000/svg";
const scene = document.getElementById("scene");

/* Rod-tip anchor in scene coords: fisherman translate(800,675) scale(0.66),
   rod tip local (390,-270) → (1057,497).                                    */
const ROD_TIP = { x: 1057, y: 497 };
/* A hooked fish is reeled onto the near bank, just left of the angler.      */
const LANDING = { x: 560, y: 772 };

const FISH = [
  { key: "about",       species: "bass",     label: "About Me",    x: 320,  y: 545, scale: 0.82, flip: true  },
  { key: "projects",    species: "walleye",  label: "Projects",    x: 476,  y: 632, scale: 0.74, flip: true  },
  { key: "experiences", species: "pike",     label: "Experiences", x: 1258, y: 520, scale: 0.86, flip: false },
  { key: "connect",     species: "sturgeon", label: "Connect",     x: 1140, y: 634, scale: 0.80, flip: false }
];

/* ============================================================================
   FISH ART — realistic-clipart style (based on the reference pike): clean dark
   outlines, gradient body volume, light spots/markings, and warm tan fins with
   brown mottling + rays. Drawn nose-LEFT, ~250 long.
   ========================================================================== */
/* Fin ray helper: thin darker lines across a fin for realism. */
function rays(segs, col) { return `<path d="${segs}" fill="none" stroke="${col}" stroke-width="1.3" opacity="0.55"/>`; }

const FISH_ART = {
  /* Largemouth bass — deep robust body, huge mouth past the eye, notched
     dorsal (spines then soft lobe), jagged dark midline stripe. */
  bass() {
    const O = "#26301a", FF = "#69724c", FD = "#414a2b";
    return `
      <path d="M98,-2 C122,-26 146,-22 156,-36 C147,-14 147,16 156,40 C146,26 122,28 98,4 Z" fill="${FF}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
      ${rays("M116,-18 L150,-30 M116,0 L152,0 M116,18 L150,30", FD)}
      <path d="M26,-46 C40,-60 60,-58 68,-44 C54,-48 38,-46 30,-40 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-32,-42 L-26,-62 L-17,-45 L-8,-62 L1,-45 L10,-62 L18,-45 L23,-52 Z" fill="${FF}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M42,44 C54,64 74,62 84,52 C70,48 56,44 48,36 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      ${rays("M52,44 L60,58 M64,44 L72,58", FD)}
      <path d="M-120,-2 C-108,-22 -74,-40 -34,-44 C20,-48 68,-40 100,-18 C110,-10 110,10 100,18 C68,40 20,48 -34,44 C-74,40 -108,22 -120,10 C-128,6 -128,2 -120,-2 Z" fill="url(#g-bass)" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-116,14 C-70,34 20,42 98,16 C20,34 -60,32 -112,16 Z" fill="#eeeccb" opacity="0.3"/>
      <path d="M-86,-3 Q-58,7 -30,-3 Q-2,-11 26,-2 Q54,7 86,-2 L86,6 Q54,13 26,4 Q-2,-4 -30,4 Q-58,13 -86,5 Z" fill="#2b3417" opacity="0.6"/>
      <path d="M-30,42 C-20,60 -2,60 8,50 C-8,46 -22,42 -30,34 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-58,8 C-46,30 -28,32 -18,24 C-34,20 -50,14 -58,2 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-92,-26 C-80,-8 -80,10 -90,26" stroke="${O}" stroke-width="2" fill="none" opacity="0.5"/>
      <path d="M-120,2 C-133,6 -137,15 -126,19 C-118,15 -114,9 -113,5 Z" fill="url(#g-bass)" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
      <path d="M-120,4 C-108,11 -94,12 -84,9" stroke="${O}" stroke-width="1.8" fill="none" opacity="0.7"/>
      <circle cx="-96" cy="-16" r="8.5" fill="#d7cd97" stroke="${O}" stroke-width="1.5"/><circle cx="-96" cy="-16" r="4.3" fill="#1a1305"/><circle cx="-98" cy="-18" r="1.5" fill="#fff" opacity="0.85"/>
    `;
  },
  /* Northern pike — long torpedo body, duck-bill snout, single dorsal set far
     back opposite the anal fin, rows of light bean-shaped spots. */
  pike() {
    const O = "#283420", FF = "#b3854a", FD = "#7a5730", FR = "#5c4324", SP = "#e6e6c4";
    return `
      <path d="M104,-2 C126,-24 150,-22 164,-36 C153,-16 153,16 164,38 C150,24 126,26 104,4 C112,2 112,-2 104,-2 Z" fill="${FF}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
      <ellipse cx="146" cy="-22" rx="8" ry="5" fill="${FD}" opacity="0.7"/><ellipse cx="148" cy="24" rx="8" ry="5" fill="${FD}" opacity="0.7"/>
      ${rays("M120,-20 L156,-30 M120,-2 L160,-2 M120,20 L156,30", FR)}
      <path d="M56,-26 C72,-44 96,-42 104,-26 C88,-32 66,-32 54,-20 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <ellipse cx="78" cy="-28" rx="9" ry="5" fill="${FD}" opacity="0.6"/>
      <path d="M52,26 C66,44 88,42 96,32 C82,30 64,26 56,20 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-135,6 C-118,-8 -96,-14 -66,-22 C-10,-30 62,-30 106,-16 C116,-10 116,10 106,16 C62,30 -10,32 -66,24 C-96,20 -118,18 -135,6 Z" fill="url(#g-pike)" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-130,8 C-70,26 40,28 104,4 C40,22 -60,22 -126,8 Z" fill="#e6e4c0" opacity="0.26"/>
      <g fill="${SP}">
        <ellipse cx="-44" cy="-8" rx="7" ry="4"/><ellipse cx="-14" cy="6" rx="7" ry="4"/><ellipse cx="16" cy="-8" rx="7" ry="4"/>
        <ellipse cx="46" cy="6" rx="6.5" ry="3.8"/><ellipse cx="-70" cy="8" rx="6.5" ry="3.6"/><ellipse cx="76" cy="-4" rx="6" ry="3.4"/>
        <ellipse cx="-30" cy="-18" rx="5" ry="3"/><ellipse cx="2" cy="16" rx="5" ry="3"/><ellipse cx="-58" cy="-4" rx="5" ry="3"/><ellipse cx="32" cy="16" rx="5" ry="3"/><ellipse cx="60" cy="-8" rx="5" ry="3"/>
      </g>
      <path d="M-8,24 C2,42 20,42 28,33 C14,30 2,27 -6,20 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-64,8 C-52,28 -34,30 -24,22 C-40,18 -56,12 -64,2 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-92,-18 C-82,-4 -82,10 -90,20" stroke="${O}" stroke-width="2" fill="none" opacity="0.5"/>
      <path d="M-135,8 C-151,10 -157,16 -146,20 C-138,17 -136,12 -134,9 Z" fill="url(#g-pike)" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-135,9 C-120,13 -104,13 -96,11" stroke="${O}" stroke-width="1.8" fill="none" opacity="0.7"/>
      <circle cx="-92" cy="-10" r="7.5" fill="#e0d5a8" stroke="${O}" stroke-width="1.5"/><circle cx="-92" cy="-10" r="3.8" fill="#171a0d"/><circle cx="-94" cy="-12" r="1.4" fill="#fff" opacity="0.85"/>
    `;
  },
  /* Walleye — two separate dorsals (spiny w/ dark rear blotch, then soft), huge
     glassy silvery eye, forked tail with white lower-lobe tip, brassy w/ saddles. */
  walleye() {
    const O = "#33361b", FF = "#94a054", FR = "#4a5326", SP = "#2c3018", PL = "#d7d3a2";
    return `
      <!-- caudal: forked, dark-spotted, white lower tip -->
      <path d="M100,0 C124,-26 148,-22 158,-36 C148,-14 158,18 158,42 C148,30 124,32 100,4 Z" fill="${FF}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
      <g fill="${SP}" opacity="0.6"><ellipse cx="126" cy="-22" rx="3" ry="2"/><ellipse cx="140" cy="-28" rx="3" ry="2"/><ellipse cx="132" cy="-10" rx="2.8" ry="1.9"/><ellipse cx="130" cy="14" rx="2.8" ry="1.9"/><ellipse cx="143" cy="22" rx="3" ry="2"/><ellipse cx="136" cy="4" rx="2.4" ry="1.7"/></g>
      <path d="M120,22 C136,30 150,28 158,36 C150,22 140,16 130,12 Z" fill="#eef0d8" stroke="${O}" stroke-width="1.4" stroke-linejoin="round"/>
      ${rays("M118,-18 L152,-28 M120,-2 L156,-2", FR)}
      <!-- soft (second) dorsal, spotted -->
      <path d="M22,-34 C36,-52 58,-50 68,-34 C54,-38 34,-38 24,-28 Z" fill="${FF}" stroke="${O}" stroke-width="1.7" stroke-linejoin="round"/>
      <g fill="${SP}" opacity="0.55"><ellipse cx="34" cy="-38" rx="3" ry="2"/><ellipse cx="46" cy="-42" rx="3" ry="2"/><ellipse cx="58" cy="-38" rx="2.8" ry="1.9"/></g>
      <!-- tall spiny first dorsal: spiky, spotted membrane, dark rear blotch -->
      <path d="M-42,-34 L-39,-70 L-30,-44 L-23,-67 L-15,-44 L-7,-64 L1,-44 L9,-59 L15,-40 L19,-34 Z" fill="${FF}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
      <g fill="${SP}" opacity="0.5"><ellipse cx="-30" cy="-48" rx="2.6" ry="2"/><ellipse cx="-15" cy="-46" rx="2.6" ry="2"/><ellipse cx="0" cy="-46" rx="2.6" ry="2"/><ellipse cx="11" cy="-44" rx="2.3" ry="1.7"/></g>
      <path d="M7,-56 L14,-58 L16,-40 L9,-40 Z" fill="#211a0c" opacity="0.85"/>
      <!-- anal (pale) -->
      <path d="M36,38 C50,56 70,54 80,44 C66,42 52,38 44,30 Z" fill="${PL}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
      <!-- body -->
      <path d="M-126,0 C-112,-16 -84,-30 -44,-36 C10,-40 66,-34 102,-16 C112,-8 112,8 102,16 C66,34 10,40 -44,36 C-84,30 -112,16 -126,0 Z" fill="url(#g-walleye)" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-120,4 C-70,26 20,32 100,10 C20,28 -60,26 -116,6 Z" fill="#ece6bf" opacity="0.3"/>
      <!-- irregular dark mottled saddles -->
      <g fill="#333a1a" opacity="0.42"><path d="M-60,-30 C-54,-6 -50,14 -52,28 C-58,12 -62,-8 -60,-30 Z"/><path d="M-24,-34 C-18,-8 -14,14 -16,30 C-22,12 -28,-10 -24,-34 Z"/><path d="M14,-34 C20,-8 22,14 20,30 C14,12 10,-10 14,-34 Z"/><path d="M50,-26 C55,-4 56,12 55,24 C50,10 47,-6 50,-26 Z"/></g>
      <!-- pelvic (pale) -->
      <path d="M-30,36 C-20,54 -4,54 6,45 C-8,42 -22,38 -30,30 Z" fill="${PL}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
      <!-- pectoral -->
      <path d="M-58,8 C-46,28 -30,30 -20,23 C-36,19 -50,13 -58,2 Z" fill="${FF}" stroke="${O}" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M-92,-22 C-82,-6 -82,10 -90,24" stroke="${O}" stroke-width="2" fill="none" opacity="0.5"/>
      <path d="M-126,2 C-138,6 -142,15 -131,19 C-123,15 -119,9 -118,5 Z" fill="url(#g-walleye)" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M-126,4 C-114,10 -100,11 -92,8" stroke="${O}" stroke-width="1.6" fill="none" opacity="0.65"/>
      <!-- big glassy walleye eye -->
      <circle cx="-94" cy="-12" r="11.5" fill="#eef0d8" stroke="${O}" stroke-width="1.7"/><circle cx="-94" cy="-12" r="7" fill="#cdd4bf"/><circle cx="-94" cy="-12" r="4" fill="#1c1608"/><circle cx="-97" cy="-15" r="2.4" fill="#fff" opacity="0.95"/>
    `;
  },
  /* Lake sturgeon — elongate plated body, long snout with 4 barbels + underslung
     mouth, rows of bony scutes, shark-like heterocercal tail (long upper lobe). */
  sturgeon() {
    const O = "#3a3324", FF = "#8a7550", FD = "#5e4d33", BR = "#b07a63";
    return `
      <!-- heterocercal (shark-like) tail, long upper lobe -->
      <path d="M108,-4 C134,-46 158,-50 172,-64 C160,-30 160,10 140,26 C130,14 118,4 108,-2 Z" fill="${FF}" stroke="${O}" stroke-width="2" stroke-linejoin="round"/>
      ${rays("M124,-22 L162,-52 M126,-4 L152,-16", FD)}
      <!-- dorsal + anal fins, set far back -->
      <path d="M62,-22 C76,-38 96,-36 102,-22 C88,-28 70,-28 60,-16 Z" fill="${FF}" stroke="${O}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M56,24 C70,40 88,38 96,30 C82,28 66,24 58,18 Z" fill="${FF}" stroke="${O}" stroke-width="1.7" stroke-linejoin="round"/>
      <!-- body -->
      <path d="M-140,8 C-128,2 -116,-2 -104,-6 C-70,-18 -20,-26 12,-24 C70,-22 104,-12 112,-2 C104,10 70,24 12,26 C-20,28 -70,22 -104,16 C-116,14 -128,12 -140,8 Z" fill="url(#g-sturgeon)" stroke="${O}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M-120,12 C-60,24 60,22 108,0 C60,18 -60,18 -116,12 Z" fill="#e6dcc0" opacity="0.3"/>
      <!-- prominent dorsal scute ridge (pointed, dark-outlined) -->
      <g fill="#655a3d" stroke="${O}" stroke-width="1" stroke-linejoin="round">
        <path d="M-102,-6 l6,-10 l6,10 Z"/><path d="M-86,-12 l6,-10 l6,10 Z"/><path d="M-70,-17 l6,-10 l6,10 Z"/><path d="M-54,-21 l6,-10 l6,10 Z"/><path d="M-38,-24 l6,-10 l6,10 Z"/><path d="M-22,-25 l6,-10 l6,10 Z"/><path d="M-6,-25 l6,-10 l6,10 Z"/><path d="M10,-24 l6,-10 l6,10 Z"/><path d="M26,-21 l6,-9 l6,9 Z"/><path d="M42,-17 l5,-8 l5,8 Z"/>
      </g>
      <!-- lateral scute row (light diamonds) -->
      <g fill="#d0c9ac" stroke="${O}" stroke-width="0.8"><path d="M-84,2 l6,-4 l6,4 l-6,4 Z"/><path d="M-60,4 l6,-4 l6,4 l-6,4 Z"/><path d="M-36,5 l6,-4 l6,4 l-6,4 Z"/><path d="M-12,5 l6,-4 l6,4 l-6,4 Z"/><path d="M12,4 l6,-4 l6,4 l-6,4 Z"/><path d="M36,3 l5,-3 l5,3 l-5,3 Z"/><path d="M60,2 l5,-3 l5,3 l-5,3 Z"/></g>
      <!-- pelvic + large low pectoral -->
      <path d="M26,24 C38,42 56,40 66,31 C52,29 38,26 30,19 Z" fill="${FF}" stroke="${O}" stroke-width="1.7" stroke-linejoin="round"/>
      <path d="M-68,10 C-56,34 -32,36 -20,27 C-40,22 -58,15 -68,2 Z" fill="${FF}" stroke="${O}" stroke-width="1.8" stroke-linejoin="round"/>
      <!-- 4 reddish barbels + underslung mouth -->
      <g stroke="${BR}" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M-120,14 q-6,10 -3,20"/><path d="M-112,15 q-5,11 -1,21"/><path d="M-104,16 q-4,11 0,21"/><path d="M-96,16 q-3,10 1,20"/></g>
      <path d="M-104,20 q-8,6 -2,12 q9,-1 13,-9 Z" fill="#2a201c" opacity="0.75"/>
      <path d="M-88,-6 C-80,4 -80,12 -86,18" stroke="${O}" stroke-width="1.6" fill="none" opacity="0.4"/>
      <circle cx="-96" cy="-6" r="5.5" fill="#ddd4bd" stroke="${O}" stroke-width="1.4"/><circle cx="-96" cy="-6" r="2.8" fill="#181410"/>
    `;
  }
};

/* ============================================================================
   BUILD
   ========================================================================== */
const bigLayer   = document.getElementById("big-fish");
const smallLayer = document.getElementById("small-fish");
const plantLayer = document.getElementById("plants");
const starLayer  = document.getElementById("stars");
const fishById   = {};

function el(tag, attrs, inner) {
  const n = document.createElementNS(SVGNS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (inner != null) n.innerHTML = inner;
  return n;
}

FISH.forEach(f => {
  const g = el("g", {
    class: "big-fish", "data-key": f.key, tabindex: "0", role: "button",
    "aria-label": `${f.label} — reel in the ${f.species}`,
    transform: `translate(${f.x},${f.y}) scale(${f.flip ? -f.scale : f.scale}, ${f.scale})`
  });
  // cast shadow (kept out of the lit art so the lighting filter doesn't round it)
  g.appendChild(el("ellipse", { class: "fish-shadow", cx: 0, cy: 50, rx: 150, ry: 16, fill: "url(#fishShadow)" }));
  const art = el("g", { class: "big-fish__art" }, FISH_ART[f.species]());
  g.appendChild(art);
  bigLayer.appendChild(g);

  const label = el("g", { class: "fish-label", transform: `translate(${f.x},${f.y - 62})` });
  label.innerHTML = `<rect x="-62" y="-20" width="124" height="32" rx="16" opacity="0.72"/>
    <text x="0" y="2" text-anchor="middle" class="fish-label__text">${f.label}</text>`;
  bigLayer.appendChild(label);

  fishById[f.key] = { cfg: f, group: g, label, art, home: { x: f.x, y: f.y } };
  g.addEventListener("click", () => reelIn(f.key));
  g.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); reelIn(f.key); } });
});

/* small ambient fish */
function smallFishMarkup(color) {
  return `<path d="M-14,0 C-8,-7 8,-8 16,-4 C12,-1 12,1 16,4 C8,8 -8,7 -14,0 Z" fill="${color}"/>
          <path d="M16,0 C22,-6 26,-5 30,-8 C26,-2 26,2 30,8 C26,5 22,6 16,0 Z" fill="${color}"/>
          <circle cx="-9" cy="-1.5" r="1.5" fill="#1a201d"/>`;
}
const SMALL_COLORS = ["#7f948c", "#8a9a7c", "#9a9576", "#6f8480", "#93917f"];
for (let i = 0; i < 15; i++) {
  const y = 440 + Math.random() * 250;   /* kept well below the waterline (y≈360) */
  const dur = 18 + Math.random() * 22;
  const size = 0.5 + Math.random() * 0.8;
  const rtl = Math.random() < 0.5;                    // rtl = swims leftward
  const outer = el("g", { transform: `translate(0,${y.toFixed(0)})`, opacity: (0.4 + Math.random() * 0.3).toFixed(2) });
  const swimmer = el("g", { class: rtl ? "swim-rtl" : "swim-ltr" });
  swimmer.style.animationDuration = dur.toFixed(1) + "s";
  swimmer.style.animationDelay = (-Math.random() * dur).toFixed(1) + "s";
  // sprite is drawn nose-LEFT: keep it for leftward swimmers, mirror it for rightward ones
  swimmer.appendChild(el("g", { transform: `scale(${(rtl ? size : -size).toFixed(2)},${size.toFixed(2)})` }, smallFishMarkup(SMALL_COLORS[i % SMALL_COLORS.length])));
  outer.appendChild(swimmer);
  smallLayer.appendChild(outer);
}

/* specular sun-glitter on the water — brighter/larger toward the foreground */
const glitterLayer = document.getElementById("glitter");
let glitterMarkup = "";
for (let i = 0; i < 90; i++) {
  const y = 372 + Math.random() * 320;
  const depth = (y - 372) / 320;                 // 0 at horizon → 1 near shore
  const x = 300 + Math.random() * 1000 + (depth * (Math.random() - 0.5) * 500);
  const w = (2 + depth * 9) * (0.6 + Math.random() * 0.8);
  glitterMarkup += `<ellipse class="glint" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="${w.toFixed(1)}" ry="${(w * 0.28 + 0.5).toFixed(1)}" opacity="${(0.25 + Math.random() * 0.5).toFixed(2)}"/>`;
}
glitterLayer.innerHTML = glitterMarkup;

/* stars (only visible in the night theme, via CSS opacity) */
let starMarkup = "";
for (let i = 0; i < 60; i++) {
  starMarkup += `<circle cx="${(Math.random() * 1600).toFixed(0)}" cy="${(Math.random() * 300).toFixed(0)}" r="${(0.7 + Math.random() * 1.6).toFixed(2)}" opacity="${(0.4 + Math.random() * 0.6).toFixed(2)}"/>`;
}
starLayer.innerHTML = starMarkup;

/* framing plants: cattails + grass tufts in the near corners */
function reed(x, base, h, sway, tone) {
  const headTop = base - h;
  return `<g class="reed" style="--sway:${sway}deg;transform-origin:${x}px ${base}px">
    <path d="M${x},${base} C${x - 6},${base - h * 0.5} ${x + 4},${base - h * 0.8} ${x},${headTop}" fill="none" stroke="${tone}" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="${x}" cy="${headTop + 14}" rx="7" ry="20" fill="#6a563d"/>
    <path d="M${x},${headTop + 34} L${x},${headTop + 46}" stroke="${tone}" stroke-width="3"/></g>`;
}
function blade(x, base, h, curve, tone) {
  return `<path class="reed" style="--sway:${(Math.random()*3+1).toFixed(1)}deg;transform-origin:${x}px ${base}px"
      d="M${x},${base} C${x + curve},${base - h * 0.6} ${x + curve},${base - h * 0.9} ${x + curve * 0.4},${base - h}" fill="none" stroke="${tone}" stroke-width="5" stroke-linecap="round"/>`;
}
let plants = "";
plants += reed(64, 900, 176, 2.2, "#5c6a4c") + reed(100, 906, 200, -1.8, "#66744f") + reed(136, 902, 150, 2.6, "#586647");
for (let i = 0; i < 7; i++) plants += blade(26 + i * 24, 906, 80 + Math.random() * 60, (Math.random() * 40 - 20), i % 2 ? "#5f6e4e" : "#6d7a55");
plants += reed(1536, 902, 184, -2.2, "#5c6a4c") + reed(1500, 906, 150, 1.9, "#66744f") + reed(1566, 900, 134, -2.6, "#586647");
for (let i = 0; i < 7; i++) plants += blade(1440 + i * 24, 906, 80 + Math.random() * 60, (Math.random() * 40 - 20), i % 2 ? "#5f6e4e" : "#6d7a55");
plantLayer.innerHTML = plants;

/* ============================================================================
   REEL-IN SEQUENCE
   ========================================================================== */
const line = document.getElementById("fishing-line");
const bobber = document.getElementById("bobber");
const rod = document.getElementById("rod");
const rodtip = document.getElementById("rodtip");
const fisherman = document.getElementById("fisherman");
const hint = document.getElementById("hint");
let busy = false;

/* Angler faces right by default; mirror him to cast at left-side fish. */
const ANGLER_RIGHT = "translate(800,675) scale(0.66,0.66)";
const ANGLER_LEFT  = "translate(800,675) scale(-0.66,0.66)";

/* Live rod-tip position in scene coords — follows the rod as it bends on a
   tug, so the fishing line stays attached to the tip. Falls back to the
   at-rest constant if the matrix can't be read. */
const svgPt = scene.createSVGPoint();
function rodTip() {
  const sctm = scene.getScreenCTM();
  const m = rodtip.getScreenCTM();
  if (sctm && m) {
    svgPt.x = 390; svgPt.y = -270;                  // rod-tip point in #rod local coords
    const p = svgPt.matrixTransform(m).matrixTransform(sctm.inverse());  // → viewBox coords
    if (isFinite(p.x) && isFinite(p.y) && p.x > 440 && p.x < 1200 && p.y > 360 && p.y < 640) return p;
  }
  return ROD_TIP;
}

const easeInOut = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const lerp = (a, b, t) => a + (b - a) * t;

function animate(dur, onFrame, ease = easeInOut) {
  return new Promise(res => {
    const t0 = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - t0) / dur);
      onFrame(ease(t));
      if (t < 1) requestAnimationFrame(step); else res();
    })(performance.now());
  });
}
function setFishPos(fx, x, y) {
  const s = fx.cfg;
  fx.group.setAttribute("transform", `translate(${x},${y}) scale(${s.flip ? -s.scale : s.scale}, ${s.scale})`);
  fx.label.setAttribute("transform", `translate(${x},${y - 62})`);
}
function drawLine(fx, x, y) {
  const tip = rodTip();
  const cx = (tip.x + x) / 2, cy = Math.min(tip.y, y) - 28;
  line.setAttribute("d", `M${tip.x},${tip.y} Q${cx},${cy} ${x},${y}`);
  bobber.setAttribute("cx", x); bobber.setAttribute("cy", y);
}

async function reelIn(key) {
  if (busy) return;
  busy = true;
  hint.classList.add("gone");
  const fx = fishById[key];
  const start = { ...fx.home };

  // face the fish's side and reel it onto the nearer bank
  const left = start.x < 800;
  const landing = left ? { x: 560, y: 772 } : { x: 1040, y: 772 };
  fisherman.setAttribute("transform", left ? ANGLER_LEFT : ANGLER_RIGHT);

  drawLine(fx, start.x, start.y);
  line.style.opacity = 1; bobber.style.opacity = 1;
  rod.classList.add("rod--tug");
  fx.art.classList.add("hooked");

  await animate(450, t => { const j = Math.sin(t * Math.PI * 6) * 9 * (1 - t); setFishPos(fx, start.x + j, start.y); drawLine(fx, start.x + j, start.y); }, x => x);
  await animate(1550, t => {
    const x = lerp(start.x, landing.x, t);
    const y = lerp(start.y, landing.y, t) + Math.sin(t * Math.PI * 5) * 7 * (1 - t);
    setFishPos(fx, x, y); drawLine(fx, x, y);
  }, easeInOut);
  await animate(300, t => { setFishPos(fx, landing.x, landing.y - t * 20); drawLine(fx, landing.x, landing.y - t * 20); }, easeOut);

  openSection(key);                 // reel pulls the page down into the section
  fx.art.classList.remove("hooked");

  await sectionClosed();            // waits for "Return to fishing"
  await animate(1200, t => { const x = lerp(landing.x, start.x, t), y = lerp(landing.y, start.y, t); setFishPos(fx, x, y); drawLine(fx, x, y); }, easeInOut);

  line.style.opacity = 0; bobber.style.opacity = 0;
  rod.classList.remove("rod--tug");
  fisherman.setAttribute("transform", ANGLER_RIGHT);   // reset to default facing
  busy = false;
}

/* ============================================================================
   SECTION STAGE — the reel pulls the page down into a full-height section,
   with a "Return to fishing" button to surface back to the pond.
   ========================================================================== */
const stage = document.getElementById("stage");
const sTitle = document.getElementById("stage-title");
const sSpecies = document.getElementById("stage-species");
const sBody = document.getElementById("stage-body");
const returnBtn = document.getElementById("return-btn");
let resolveClose = null;

function openSection(key) {
  const data = CONTENT[key];
  sTitle.textContent = data.title;
  sSpecies.textContent = "You caught a " + data.species + "!";
  sBody.innerHTML = (data.photo ? `<img class="stage__photo" src="${data.photo}" alt="${data.title}" />` : "") + data.body;
  stage.classList.add("active");
  stage.setAttribute("aria-hidden", "false");
  // let the section mount, then smoothly draw the page down into it
  requestAnimationFrame(() => stage.scrollIntoView({ behavior: "smooth", block: "start" }));
}
function sectionClosed() { return new Promise(res => { resolveClose = res; }); }
function closeSection() {
  window.scrollTo({ top: 0, behavior: "smooth" });   // surface back to the pond
  setTimeout(() => {
    stage.classList.remove("active");
    stage.setAttribute("aria-hidden", "true");
    if (resolveClose) { resolveClose(); resolveClose = null; }
  }, 700);
}
returnBtn.addEventListener("click", closeSection);
document.addEventListener("keydown", e => { if (e.key === "Escape" && stage.classList.contains("active")) closeSection(); });

/* ============================================================================
   THEME TOGGLE — Day / Dusk / Night (remembers choice)
   ========================================================================== */
const THEMES = ["day", "sunset", "night"];
const themeBtns = [...document.querySelectorAll("[data-theme-btn]")];
function setTheme(t) {
  if (!THEMES.includes(t)) t = "day";
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("pondTheme", t); } catch (e) {}
  themeBtns.forEach(b => b.setAttribute("aria-pressed", b.dataset.themeBtn === t ? "true" : "false"));
}
themeBtns.forEach(b => b.addEventListener("click", () => setTheme(b.dataset.themeBtn)));
let savedTheme = "day";
try { savedTheme = localStorage.getItem("pondTheme") || "day"; } catch (e) {}
setTheme(savedTheme);

/* ============================================================================
   RESPONSIVE FRAMING
   ========================================================================== */
function frameScene() {
  const ratio = window.innerWidth / window.innerHeight;
  scene.setAttribute("preserveAspectRatio", ratio < 1.35 ? "xMidYMid meet" : "xMidYMax slice");
}
frameScene();
window.addEventListener("resize", frameScene);
