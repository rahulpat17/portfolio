/** Parametric body + marking definitions for every Ontario species in the lake. */
import type { Species } from '../../content/sections';

export type TailType = 'forked' | 'emarginate' | 'rounded' | 'heterocercal';
export type Behaviour = 'cruiser' | 'ambusher' | 'bottom' | 'schooler' | 'ancient' | 'ambient' | 'ambientBottom';

export interface FinSpec {
  start: number;
  end: number;
  height: number;
  spiny?: boolean;
}

export interface SpeciesConfig {
  id: Species;
  /** Rendered length in metres. */
  length: number;
  /** Max body half-height as a fraction of length. */
  depth: number;
  depthPos: number;
  /** <1 blunt head, >1 pointed snout. */
  headPow: number;
  peduncle: number;
  bodyEnd: number;
  /** Width / height ratio mid-body and at the head (flat heads > 1). */
  width: number;
  headWidth: number;
  /** Back hump (+) */
  arch: number;
  /** Vertical snout offset as a fraction of local height (+ = mouth underslung). */
  snoutUp: number;
  /** Flattens the snout vertically (pike duckbill). */
  snoutFlat: number;
  tail: TailType;
  tailSize: number;
  dorsal: FinSpec[];
  anal: FinSpec;
  pectoral: number;
  pelvic: number;
  barbels: 0 | 4 | 8;
  barbelLength: number;
  eyeSize: number;
  eyePos: number;
  eyeHeight: number;
  scutes: boolean;
  colors: { back: string; side: string; belly: string; fin: string; finEdge: string; eye: string };
  swimFreq: number;
  swimAmp: number;
  speed: number;
  behaviour: Behaviour;
  /** Preferred depth band (fraction of zone height from bottom, 0..1). */
  depthPref: [number, number];
}

const base = {
  snoutUp: 0,
  snoutFlat: 0,
  barbels: 0 as const,
  barbelLength: 0,
  scutes: false,
  eyeHeight: 0.62,
  pectoral: 0.07,
  pelvic: 0.05,
};

export const SPECIES: Record<Species, SpeciesConfig> = {
  largemouthBass: {
    ...base,
    id: 'largemouthBass',
    length: 1.23,
    depth: 0.125,
    depthPos: 0.38,
    headPow: 0.62,
    peduncle: 0.04,
    bodyEnd: 0.8,
    width: 0.55,
    headWidth: 0.72,
    arch: 0.08,
    tail: 'emarginate',
    tailSize: 0.12,
    dorsal: [
      { start: 0.3, end: 0.5, height: 0.065, spiny: true },
      { start: 0.5, end: 0.67, height: 0.08 },
    ],
    anal: { start: 0.6, end: 0.71, height: 0.06 },
    eyeSize: 0.026,
    eyePos: 0.11,
    colors: { back: '#3f5e27', side: '#8ea25a', belly: '#ece6c6', fin: '#6f7f45', finEdge: '#55673a', eye: '#b8892a' },
    swimFreq: 6,
    swimAmp: 0.05,
    speed: 0.42,
    behaviour: 'cruiser',
    depthPref: [0.35, 0.85],
  },
  northernPike: {
    ...base,
    id: 'northernPike',
    length: 1.76,
    depth: 0.068,
    depthPos: 0.55,
    headPow: 0.95,
    peduncle: 0.032,
    bodyEnd: 0.83,
    width: 0.62,
    headWidth: 1.15,
    arch: 0.0,
    snoutFlat: 0.55,
    tail: 'forked',
    tailSize: 0.095,
    dorsal: [{ start: 0.66, end: 0.77, height: 0.07 }],
    anal: { start: 0.67, end: 0.78, height: 0.06 },
    pectoral: 0.055,
    pelvic: 0.045,
    eyeSize: 0.018,
    eyePos: 0.13,
    eyeHeight: 0.7,
    colors: { back: '#33472a', side: '#667c40', belly: '#efe9d2', fin: '#9a5a32', finEdge: '#6b3e22', eye: '#c9a43a' },
    swimFreq: 5,
    swimAmp: 0.04,
    speed: 0.3,
    behaviour: 'ambusher',
    depthPref: [0.45, 0.9],
  },
  channelCatfish: {
    ...base,
    id: 'channelCatfish',
    length: 1.43,
    depth: 0.085,
    depthPos: 0.3,
    headPow: 0.42,
    peduncle: 0.03,
    bodyEnd: 0.82,
    width: 0.72,
    headWidth: 1.3,
    arch: 0.12,
    tail: 'forked',
    tailSize: 0.11,
    dorsal: [
      { start: 0.29, end: 0.37, height: 0.09, spiny: true },
      { start: 0.68, end: 0.73, height: 0.022 },
    ],
    anal: { start: 0.55, end: 0.76, height: 0.05 },
    pectoral: 0.075,
    barbels: 8,
    barbelLength: 0.16,
    eyeSize: 0.012,
    eyePos: 0.08,
    eyeHeight: 0.58,
    colors: { back: '#4f5f6c', side: '#8494a2', belly: '#eaeff1', fin: '#5c6a76', finEdge: '#3d4852', eye: '#2a2a2a' },
    swimFreq: 4,
    swimAmp: 0.045,
    speed: 0.22,
    behaviour: 'bottom',
    depthPref: [0.0, 0.25],
  },
  walleye: {
    ...base,
    id: 'walleye',
    length: 1.23,
    depth: 0.082,
    depthPos: 0.4,
    headPow: 0.78,
    peduncle: 0.034,
    bodyEnd: 0.81,
    width: 0.6,
    headWidth: 0.75,
    arch: 0.03,
    tail: 'forked',
    tailSize: 0.1,
    dorsal: [
      { start: 0.29, end: 0.47, height: 0.07, spiny: true },
      { start: 0.52, end: 0.66, height: 0.06 },
    ],
    anal: { start: 0.62, end: 0.72, height: 0.055 },
    eyeSize: 0.034,
    eyePos: 0.12,
    eyeHeight: 0.66,
    colors: { back: '#5e4f22', side: '#b39747', belly: '#f0e9d0', fin: '#8e7a3e', finEdge: '#5b4c24', eye: '#e8dcb0' },
    swimFreq: 5.5,
    swimAmp: 0.045,
    speed: 0.36,
    behaviour: 'schooler',
    depthPref: [0.35, 0.65],
  },
  lakeSturgeon: {
    ...base,
    id: 'lakeSturgeon',
    length: 2.34,
    depth: 0.064,
    depthPos: 0.33,
    headPow: 1.15,
    peduncle: 0.022,
    bodyEnd: 0.78,
    width: 0.82,
    headWidth: 1.05,
    arch: 0.06,
    snoutUp: 0.35,
    tail: 'heterocercal',
    tailSize: 0.13,
    dorsal: [{ start: 0.66, end: 0.75, height: 0.06 }],
    anal: { start: 0.69, end: 0.76, height: 0.05 },
    pectoral: 0.065,
    pelvic: 0.04,
    barbels: 4,
    barbelLength: 0.05,
    eyeSize: 0.009,
    eyePos: 0.12,
    eyeHeight: 0.66,
    scutes: true,
    colors: { back: '#4f473b', side: '#776d5c', belly: '#d8d0bd', fin: '#5f5647', finEdge: '#3e382f', eye: '#2a2a2a' },
    swimFreq: 3,
    swimAmp: 0.035,
    speed: 0.17,
    behaviour: 'ancient',
    depthPref: [0.05, 0.4],
  },
  commonCarp: {
    ...base,
    id: 'commonCarp',
    length: 1.01,
    depth: 0.12,
    depthPos: 0.4,
    headPow: 0.6,
    peduncle: 0.045,
    bodyEnd: 0.8,
    width: 0.55,
    headWidth: 0.7,
    arch: 0.16,
    tail: 'forked',
    tailSize: 0.12,
    dorsal: [{ start: 0.35, end: 0.63, height: 0.06 }],
    anal: { start: 0.64, end: 0.72, height: 0.06 },
    barbels: 4,
    barbelLength: 0.035,
    eyeSize: 0.018,
    eyePos: 0.1,
    colors: { back: '#5e4e27', side: '#b08d3e', belly: '#e9d9a6', fin: '#8f5f37', finEdge: '#6e3e26', eye: '#c69a3a' },
    swimFreq: 4.5,
    swimAmp: 0.045,
    speed: 0.25,
    behaviour: 'ambientBottom',
    depthPref: [0.0, 0.35],
  },
  bluegill: {
    ...base,
    id: 'bluegill',
    length: 0.47,
    depth: 0.23,
    depthPos: 0.42,
    headPow: 0.55,
    peduncle: 0.05,
    bodyEnd: 0.8,
    width: 0.32,
    headWidth: 0.42,
    arch: 0.04,
    tail: 'emarginate',
    tailSize: 0.13,
    dorsal: [{ start: 0.3, end: 0.72, height: 0.09, spiny: true }],
    anal: { start: 0.56, end: 0.72, height: 0.08 },
    eyeSize: 0.04,
    eyePos: 0.11,
    colors: { back: '#3b5548', side: '#6e8a6a', belly: '#e6b85e', fin: '#61705c', finEdge: '#2a3329', eye: '#2b2b2b' },
    swimFreq: 7.5,
    swimAmp: 0.05,
    speed: 0.3,
    behaviour: 'ambient',
    depthPref: [0.4, 0.95],
  },
  smallmouthBass: {
    ...base,
    id: 'smallmouthBass',
    length: 0.96,
    depth: 0.12,
    depthPos: 0.38,
    headPow: 0.6,
    peduncle: 0.04,
    bodyEnd: 0.8,
    width: 0.55,
    headWidth: 0.7,
    arch: 0.07,
    tail: 'emarginate',
    tailSize: 0.12,
    dorsal: [
      { start: 0.3, end: 0.5, height: 0.06, spiny: true },
      { start: 0.5, end: 0.67, height: 0.075 },
    ],
    anal: { start: 0.6, end: 0.71, height: 0.06 },
    eyeSize: 0.026,
    eyePos: 0.11,
    colors: { back: '#4f3f22', side: '#9c7f4a', belly: '#e6dcc0', fin: '#7e6a40', finEdge: '#55482b', eye: '#b8402a' },
    swimFreq: 6,
    swimAmp: 0.05,
    speed: 0.4,
    behaviour: 'ambient',
    depthPref: [0.2, 0.7],
  },
  yellowPerch: {
    ...base,
    id: 'yellowPerch',
    length: 0.59,
    depth: 0.11,
    depthPos: 0.38,
    headPow: 0.7,
    peduncle: 0.035,
    bodyEnd: 0.8,
    width: 0.55,
    headWidth: 0.65,
    arch: 0.12,
    tail: 'emarginate',
    tailSize: 0.11,
    dorsal: [
      { start: 0.28, end: 0.48, height: 0.08, spiny: true },
      { start: 0.52, end: 0.66, height: 0.06 },
    ],
    anal: { start: 0.62, end: 0.71, height: 0.055 },
    eyeSize: 0.03,
    eyePos: 0.12,
    colors: { back: '#3d4622', side: '#d0b245', belly: '#f0e9cc', fin: '#c87a3a', finEdge: '#9d5528', eye: '#d6b54a' },
    swimFreq: 6.5,
    swimAmp: 0.05,
    speed: 0.34,
    behaviour: 'ambient',
    depthPref: [0.2, 0.6],
  },
  longnoseGar: {
    ...base,
    id: 'longnoseGar',
    length: 1.4,
    depth: 0.05,
    depthPos: 0.56,
    headPow: 1.7,
    peduncle: 0.026,
    bodyEnd: 0.86,
    width: 0.85,
    headWidth: 0.8,
    arch: 0.0,
    snoutFlat: 0.35,
    tail: 'rounded',
    tailSize: 0.085,
    dorsal: [{ start: 0.73, end: 0.81, height: 0.05 }],
    anal: { start: 0.72, end: 0.8, height: 0.045 },
    pectoral: 0.05,
    pelvic: 0.04,
    eyeSize: 0.013,
    eyePos: 0.21,
    eyeHeight: 0.6,
    colors: { back: '#4a5530', side: '#a3a46c', belly: '#ede7cc', fin: '#7a6e44', finEdge: '#3e3822', eye: '#c9a43a' },
    swimFreq: 3.5,
    swimAmp: 0.035,
    speed: 0.22,
    behaviour: 'ambient',
    depthPref: [0.6, 1.0],
  },
  muskellunge: {
    ...base,
    id: 'muskellunge',
    length: 1.7,
    depth: 0.074,
    depthPos: 0.55,
    headPow: 0.95,
    peduncle: 0.033,
    bodyEnd: 0.83,
    width: 0.62,
    headWidth: 1.1,
    arch: 0.0,
    snoutFlat: 0.5,
    tail: 'forked',
    tailSize: 0.1,
    dorsal: [{ start: 0.66, end: 0.77, height: 0.07 }],
    anal: { start: 0.67, end: 0.78, height: 0.06 },
    pectoral: 0.055,
    pelvic: 0.045,
    eyeSize: 0.018,
    eyePos: 0.13,
    eyeHeight: 0.7,
    colors: { back: '#58583a', side: '#b3ad7c', belly: '#f0ead8', fin: '#a3653b', finEdge: '#6e4024', eye: '#c9a43a' },
    swimFreq: 4.5,
    swimAmp: 0.04,
    speed: 0.26,
    behaviour: 'ambient',
    depthPref: [0.35, 0.85],
  },
  lakeTrout: {
    ...base,
    id: 'lakeTrout',
    length: 1.25,
    depth: 0.095,
    depthPos: 0.4,
    headPow: 0.75,
    peduncle: 0.034,
    bodyEnd: 0.81,
    width: 0.6,
    headWidth: 0.72,
    arch: 0.03,
    tail: 'forked',
    tailSize: 0.125,
    dorsal: [
      { start: 0.36, end: 0.52, height: 0.075 },
      { start: 0.72, end: 0.76, height: 0.025 },
    ],
    anal: { start: 0.64, end: 0.73, height: 0.06 },
    eyeSize: 0.024,
    eyePos: 0.11,
    colors: { back: '#34433f', side: '#7d8b84', belly: '#eeeadf', fin: '#7c6a50', finEdge: '#ece6d4', eye: '#c7b16a' },
    swimFreq: 5,
    swimAmp: 0.045,
    speed: 0.32,
    behaviour: 'ambient',
    depthPref: [0.0, 0.5],
  },
  kingSalmon: {
    ...base,
    id: 'kingSalmon',
    length: 1.4,
    depth: 0.1,
    depthPos: 0.42,
    headPow: 0.8,
    peduncle: 0.036,
    bodyEnd: 0.82,
    width: 0.55,
    headWidth: 0.68,
    arch: 0.05,
    tail: 'emarginate',
    tailSize: 0.12,
    dorsal: [
      { start: 0.36, end: 0.5, height: 0.075 },
      { start: 0.73, end: 0.77, height: 0.025 },
    ],
    anal: { start: 0.62, end: 0.72, height: 0.06 },
    eyeSize: 0.022,
    eyePos: 0.11,
    colors: { back: '#3a5460', side: '#c3cbcf', belly: '#f3f4f0', fin: '#5f6c70', finEdge: '#2e3638', eye: '#c9c2a0' },
    swimFreq: 5,
    swimAmp: 0.045,
    speed: 0.4,
    behaviour: 'ambient',
    depthPref: [0.3, 0.8],
  },
};

// ---- Body profile helpers (shared by the 3D geometry and the 2D SVG illustrations) ----

/** Half-height of the body at position s (0 = snout, 1 = tail tip), as a fraction of length. */
export function halfHeight(c: SpeciesConfig, s: number): number {
  if (s <= c.depthPos) {
    const t = s / c.depthPos;
    return c.depth * Math.pow(Math.sin((Math.PI / 2) * t), c.headPow);
  }
  if (s <= c.bodyEnd) {
    const t = (s - c.depthPos) / (c.bodyEnd - c.depthPos);
    return c.peduncle + (c.depth - c.peduncle) * (0.5 + 0.5 * Math.cos(Math.PI * t));
  }
  return c.peduncle;
}

/** Top and bottom extents (y) at s, including arch and snout offset. */
export function profile(c: SpeciesConfig, s: number): { top: number; bottom: number; center: number } {
  const h = halfHeight(c, s);
  const hump = Math.sin(Math.PI * Math.min(s / c.bodyEnd, 1)) * c.arch;
  const snoutT = Math.max(0, 1 - s / (c.depthPos * 0.7));
  const center = c.snoutUp * h * snoutT * snoutT;
  const flat = 1 - c.snoutFlat * Math.max(0, 1 - s / (c.depthPos * 0.8)) * 0.6;
  const top = center + h * (1 + hump) * flat;
  const bottom = center - h * (1 - hump * 0.4) * flat;
  return { top, bottom, center };
}

export function halfWidth(c: SpeciesConfig, s: number): number {
  const h = halfHeight(c, s);
  const headT = Math.max(0, 1 - s / (c.depthPos + 0.05));
  const ratio = c.width + (c.headWidth - c.width) * headT;
  return h * ratio;
}
