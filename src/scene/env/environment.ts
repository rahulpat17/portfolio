/**
 * Live, tweened environment parameters, exposed as shared shader uniforms.
 * Every material that cares about the time of day references these same uniform objects,
 * so one update per frame re-themes the whole scene.
 */
import * as THREE from 'three';
import type { TimeOfDay } from '../../state/store';
import { PRESETS, TOD_TWEEN, type EnvPreset } from './presets';

type Key = keyof EnvPreset;
type Val = THREE.Color | THREE.Vector3 | number;

const COLOR_KEYS: Key[] = [
  'lightColor',
  'hemiSky',
  'hemiGround',
  'skyZenith',
  'skyHorizon',
  'skyGlow',
  'cloudColor',
  'fogColor',
  'waterShallow',
  'waterDeep',
];
const KEYS = Object.keys(PRESETS.day) as Key[];

function toVal(p: EnvPreset, k: Key): Val {
  const v = p[k];
  if (k === 'sunDir') return new THREE.Vector3(...(v as [number, number, number])).normalize();
  if (COLOR_KEYS.includes(k)) return new THREE.Color(v as string);
  return v as number;
}

/** Shared uniforms: `U.skyZenith.value` etc. Plus a few non-preset uniforms. */
export const U = Object.fromEntries(KEYS.map((k) => [k, { value: toVal(PRESETS.dusk, k) }])) as {
  [K in Key]: { value: K extends 'sunDir' ? THREE.Vector3 : EnvPreset[K] extends string ? THREE.Color : number };
};

export const SU = {
  uTime: { value: 0 },
  /** xz position, start time, strength — ring ripples on the water surface. */
  uRipples: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -100, 0)) },
  /** xz position, intensity (0..1+), radius — discoverability cues above section fish. */
  uCues: { value: Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 1)) },
  uLanternPos: { value: new THREE.Vector3(-3.0, 1.45, 0.2) },
  uMoonDir: { value: new THREE.Vector3(0.3, 0.45, -0.85).normalize() },
};

let from: Record<Key, Val> = snapshot();
let to: Record<Key, Val> = snapshot();
let t = 1;

function snapshot(): Record<Key, Val> {
  const out = {} as Record<Key, Val>;
  for (const k of KEYS) {
    const v = U[k].value as Val;
    out[k] = typeof v === 'number' ? v : v.clone();
  }
  return out;
}

function presetVals(p: EnvPreset): Record<Key, Val> {
  const out = {} as Record<Key, Val>;
  for (const k of KEYS) out[k] = toVal(p, k);
  return out;
}

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

function apply(e: number) {
  for (const k of KEYS) {
    const a = from[k];
    const b = to[k];
    const u = U[k] as { value: Val };
    if (typeof a === 'number') u.value = a + ((b as number) - a) * e;
    else if (a instanceof THREE.Color) (u.value as THREE.Color).copy(a).lerp(b as THREE.Color, e);
    else (u.value as THREE.Vector3).copy(a).lerp(b as THREE.Vector3, e).normalize();
  }
}

/** Retarget the tween. Starting from the *current* values keeps rapid toggling smooth. */
export function setEnvTarget(tod: TimeOfDay, instant = false) {
  from = snapshot();
  to = presetVals(PRESETS[tod]);
  t = instant ? 1 : 0;
  if (instant) apply(1);
}

export function updateEnv(dt: number) {
  if (t >= 1) return false;
  t = Math.min(1, t + dt / TOD_TWEEN);
  apply(ease(t));
  return true;
}

/** Every env uniform under its GLSL name (`u_<key>`), plus the shared scene uniforms. */
export function envUniforms(): Record<string, { value: unknown }> {
  const out: Record<string, { value: unknown }> = { ...SU };
  for (const k of KEYS) out[`u_${k}`] = U[k];
  return out;
}

export const envNum = (k: Key) => U[k].value as number;
export const envColor = (k: Key) => U[k].value as THREE.Color;
