/** Field-journal style SVG illustration generated from the same parametric profiles as the 3D fish. */
import { useId, useMemo, type ReactElement } from 'react';
import type { Species } from '../content/sections';
import { rng } from '../lib/rng';
import { profile, SPECIES, type SpeciesConfig } from '../scene/fish/species';

const LPX = 180;
const PAD = 10;

function outline(c: SpeciesConfig, cy: number) {
  const X = (s: number) => PAD + s * LPX;
  const Y = (y: number) => cy - y * LPX;
  const top: string[] = [];
  const bottom: string[] = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * (c.bodyEnd + 0.01);
    const p = profile(c, s);
    top.push(`${X(s).toFixed(1)},${Y(p.top).toFixed(1)}`);
    bottom.unshift(`${X(s).toFixed(1)},${Y(p.bottom).toFixed(1)}`);
  }
  return { body: `M${top.join(' L')} L${bottom.join(' L')} Z`, X, Y };
}

function tailPath(c: SpeciesConfig, X: (s: number) => number, Y: (y: number) => number) {
  const s0 = c.bodyEnd - 0.01;
  const pc = profile(c, s0).center;
  const T = c.tailSize;
  const ph = c.peduncle * 0.9;
  const L = 1 - s0;
  let up = [1, T];
  let lo = [1, -T];
  let notch = [s0 + L * 0.5, 0];
  if (c.tail === 'emarginate') notch = [s0 + L * 0.82, 0];
  if (c.tail === 'rounded') {
    up = [0.97, T * 0.85];
    lo = [0.97, -T * 0.85];
    notch = [1, 0];
  }
  if (c.tail === 'heterocercal') {
    up = [1, T * 1.1];
    lo = [s0 + L * 0.62, -T * 0.62];
    notch = [s0 + L * 0.55, -T * 0.05];
  }
  const P = (s: number, y: number) => `${X(s).toFixed(1)},${Y(pc + y).toFixed(1)}`;
  return `M${P(s0, ph)} Q${P(s0 + L * 0.4, T * 0.6)} ${P(up[0], up[1])} L${P(notch[0], notch[1])} L${P(lo[0], lo[1])} Q${P(s0 + L * 0.4, -T * 0.6)} ${P(s0, -ph)} Z`;
}

function finPath(c: SpeciesConfig, f: { start: number; end: number; height: number }, top: boolean, X: (s: number) => number, Y: (y: number) => number) {
  const pts: string[] = [];
  const n = 10;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const s = f.start + t * (f.end - f.start);
    const p = profile(c, s);
    const base = top ? p.top : p.bottom;
    const env = t < 0.22 ? 0.35 + (t / 0.22) * 0.65 : 1 - ((t - 0.22) / 0.78) * 0.55;
    const h = f.height * env;
    pts.push(`${X(s - h * 0.35).toFixed(1)},${Y(base + (top ? h : -h)).toFixed(1)}`);
  }
  const p0 = profile(c, f.start);
  const p1 = profile(c, f.end);
  return `M${X(f.start)},${Y(top ? p0.top : p0.bottom)} L${pts.join(' L')} L${X(f.end)},${Y(top ? p1.top : p1.bottom)} Z`;
}

function markings(c: SpeciesConfig, X: (s: number) => number, Y: (y: number) => number) {
  const r = rng(c.id.length * 13);
  const out: ReactElement[] = [];
  const at = (s: number, frac: number) => {
    const p = profile(c, s);
    return { x: X(s), y: Y(p.bottom + (p.top - p.bottom) * frac) };
  };
  const dot = (s: number, f: number, rx: number, ry: number, fill: string, o = 0.8, k = out.length) => {
    const { x, y } = at(s, f);
    out.push(<ellipse key={k} cx={x} cy={y} rx={rx} ry={ry} fill={fill} opacity={o} />);
  };
  const bar = (s: number, w: number, fill: string, o: number) => {
    const p = profile(c, s);
    out.push(<rect key={out.length} x={X(s) - w / 2} y={Y(p.top)} width={w} height={(p.top - p.bottom) * LPX * 0.8} fill={fill} opacity={o} rx={w / 2} />);
  };
  switch (c.id) {
    case 'largemouthBass':
      for (let s = 0.16; s < 0.82; s += 0.03) dot(s, 0.5 + (r() - 0.5) * 0.08, 3 + r() * 2.5, 4 + r() * 3, '#1f2a14', 0.7);
      break;
    case 'northernPike':
      for (let row = 0; row < 4; row++) for (let s = 0.17 + row * 0.01; s < 0.83; s += 0.045) dot(s, 0.3 + row * 0.15, 2.2, 3.4, '#ece5b6', 0.9);
      break;
    case 'channelCatfish':
      for (let i = 0; i < 18; i++) dot(0.2 + r() * 0.6, 0.5 + r() * 0.35, 1.1, 1.1, '#1b2128', 0.8);
      break;
    case 'walleye':
      for (let i = 0; i < 6; i++) bar(0.25 + i * 0.1, 7, '#2e2610', 0.35);
      break;
    case 'lakeSturgeon':
      for (let s = 0.16; s < 0.66; s += 0.04) {
        dot(s, 0.98, 2.2, 1.6, '#b2a891', 0.95);
        dot(s + 0.015, 0.55, 1.8, 1.4, '#b2a891', 0.9);
        dot(s + 0.01, 0.15, 1.5, 1.2, '#b2a891', 0.85);
      }
      break;
    case 'commonCarp':
      for (let s = 0.18; s < 0.78; s += 0.04) for (let f = 0.2; f < 0.95; f += 0.16) dot(s + (f * 10 % 2) * 0.02, f, 3.4, 3, 'none', 1);
      break;
    case 'bluegill':
      for (let i = 0; i < 6; i++) bar(0.28 + i * 0.08, 5, '#1e3328', 0.35);
      dot(0.205, 0.62, 4, 6, '#0d1410', 0.95);
      break;
    case 'smallmouthBass':
      for (let i = 0; i < 10; i++) bar(0.22 + i * 0.058, 3.5, '#3a2a12', 0.4);
      break;
    case 'yellowPerch':
      for (let i = 0; i < 7; i++) bar(0.24 + i * 0.075, 5, '#2a2e10', 0.65);
      break;
    case 'longnoseGar':
      for (let i = 0; i < 30; i++) dot(0.35 + r() * 0.5, 0.35 + r() * 0.55, 1.4, 1.6, '#26301a', 0.75);
      break;
    case 'muskellunge':
      for (let s = 0.2; s < 0.82; s += 0.05) bar(s, 3, '#2f2c18', 0.45);
      break;
    case 'lakeTrout':
      for (let i = 0; i < 50; i++) dot(0.08 + r() * 0.72, 0.35 + r() * 0.6, 1.3, 1.6, '#e9e2c4', 0.85);
      break;
    case 'kingSalmon':
      for (let i = 0; i < 30; i++) dot(0.15 + r() * 0.65, 0.68 + r() * 0.3, 1.1, 1.2, '#141a1c', 0.85);
      break;
  }
  return out;
}

export function FishIllustration({ species, className, detailed = true, title }: { species: Species; className?: string; detailed?: boolean; title?: string }) {
  const c = SPECIES[species];
  const uid = useId().replace(/:/g, '');
  const h = Math.max(...[0.2, 0.4, 0.6].map((s) => profile(c, s).top - profile(c, s).bottom)) + c.tailSize * 2;
  const H = h * LPX + 34;
  const cy = H / 2 + 2;
  const data = useMemo(() => {
    const o = outline(c, cy);
    return {
      ...o,
      tail: tailPath(c, o.X, o.Y),
      fins: [...c.dorsal.map((f) => finPath(c, f, true, o.X, o.Y)), finPath(c, c.anal, false, o.X, o.Y)],
      marks: detailed ? markings(c, o.X, o.Y) : [],
    };
  }, [c, cy, detailed]);
  const eyeS = c.eyePos;
  const ep = profile(c, eyeS);
  const ey = data.Y(ep.bottom + (ep.top - ep.bottom) * c.eyeHeight);
  const er = Math.max(c.eyeSize * LPX * 0.5, 1.6);

  return (
    <svg viewBox={`0 0 ${LPX + PAD * 2} ${H}`} className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={`b${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.colors.back} />
          <stop offset="0.45" stopColor={c.colors.side} />
          <stop offset="1" stopColor={c.colors.belly} />
        </linearGradient>
        <clipPath id={`c${uid}`}>
          <path d={data.body} />
        </clipPath>
      </defs>
      <g stroke="rgba(20,20,15,0.55)" strokeWidth={detailed ? 0.8 : 0.6} strokeLinejoin="round">
        {data.fins.map((d, i) => (
          <path key={i} d={d} fill={c.colors.fin} opacity={0.92} />
        ))}
        <path d={data.tail} fill={c.colors.fin} />
        {c.id === 'walleye' && detailed && <circle cx={data.X(0.985)} cy={data.Y(profile(c, 0.8).center - c.tailSize * 0.85)} r={3} fill="#f6f3ea" stroke="none" />}
        <path d={data.body} fill={`url(#b${uid})`} />
      </g>
      {detailed && (
        <g clipPath={`url(#c${uid})`} stroke={c.id === 'commonCarp' ? 'rgba(60,40,15,0.55)' : 'none'} strokeWidth={0.7}>
          {data.marks}
          <path
            d={`M${data.X(0.2)},${data.Y(profile(c, 0.2).top * 0.35 + profile(c, 0.2).center * 0.65)} Q${data.X(0.5)},${data.Y(profile(c, 0.5).center + 0.01)} ${data.X(0.8)},${data.Y(profile(c, 0.8).center)}`}
            stroke="rgba(255,255,255,0.35)"
            strokeWidth={0.8}
            fill="none"
          />
          <path d={`M${data.X(0.2)},${data.Y(ep.top)} Q${data.X(0.235)},${data.Y(ep.center)} ${data.X(0.2)},${data.Y(ep.bottom)}`} stroke="rgba(0,0,0,0.3)" strokeWidth={1} fill="none" />
        </g>
      )}
      <circle cx={data.X(eyeS)} cy={ey} r={er} fill={c.colors.eye} stroke="rgba(0,0,0,0.6)" strokeWidth={0.5} />
      <circle cx={data.X(eyeS) + er * 0.15} cy={ey} r={er * 0.55} fill="#080808" />
      {detailed && <circle cx={data.X(eyeS) - er * 0.25} cy={ey - er * 0.3} r={er * 0.2} fill="#fff" opacity={0.8} />}
      {detailed && c.barbels > 0 && (
        <g stroke="rgba(30,30,28,0.75)" strokeWidth={c.barbels === 8 ? 0.9 : 0.7} fill="none" strokeLinecap="round">
          {c.barbels === 8 ? (
            <>
              <path d={`M${data.X(0.03)},${data.Y(ep.center)} q-6,10 4,${c.barbelLength * LPX * 0.9}`} />
              <path d={`M${data.X(0.05)},${data.Y(profile(c, 0.05).bottom)} q-2,6 0,10`} />
              <path d={`M${data.X(0.07)},${data.Y(profile(c, 0.07).bottom)} q-1,5 2,8`} />
            </>
          ) : (
            [0.05, 0.075, 0.1].map((s) => <path key={s} d={`M${data.X(s)},${data.Y(profile(c, s).bottom)} l0,${c.barbelLength * LPX * 0.6}`} />)
          )}
        </g>
      )}
    </svg>
  );
}
