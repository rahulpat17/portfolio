import type { TimeOfDay } from '../../state/store';

/** All numeric / colour parameters that change with the time of day. Colours are sRGB hex. */
export interface EnvPreset {
  sunDir: [number, number, number];
  lightColor: string;
  lightIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  skyZenith: string;
  skyHorizon: string;
  skyGlow: string;
  sunDisc: number;
  moonDisc: number;
  stars: number;
  aurora: number;
  clouds: number;
  cloudColor: string;
  fogColor: string;
  fogDensity: number;
  waterShallow: string;
  waterDeep: string;
  waterAbsorb: number;
  waterReflect: number;
  waterSpec: number;
  bloom: number;
  exposure: number;
  lantern: number;
  cue: number;
  mist: number;
  fireflies: number;
  dragonflies: number;
  night: number;
  /** Ambient boost for underwater objects so fish stay readable. */
  underwaterLift: number;
}

export const PRESETS: Record<TimeOfDay, EnvPreset> = {
  day: {
    sunDir: [0.35, 0.82, -0.45],
    lightColor: '#fff4e0',
    lightIntensity: 2.6,
    hemiSky: '#bcd9ff',
    hemiGround: '#5d5a48',
    hemiIntensity: 1.05,
    skyZenith: '#3f86d6',
    skyHorizon: '#cfe6f5',
    skyGlow: '#fff6dc',
    sunDisc: 1,
    moonDisc: 0,
    stars: 0,
    aurora: 0,
    clouds: 1,
    cloudColor: '#ffffff',
    fogColor: '#c6dcea',
    fogDensity: 0.0042,
    waterShallow: '#5c8a62',
    waterDeep: '#1b4d52',
    waterAbsorb: 0.2,
    waterReflect: 1,
    waterSpec: 1,
    bloom: 0.25,
    exposure: 1.0,
    lantern: 0,
    cue: 0.6,
    mist: 0,
    fireflies: 0,
    dragonflies: 1,
    night: 0,
    underwaterLift: 0.0,
  },
  dusk: {
    sunDir: [-0.2, 0.08, -0.98],
    lightColor: '#ffa65c',
    lightIntensity: 2.2,
    hemiSky: '#e7a7a0',
    hemiGround: '#3b2c36',
    hemiIntensity: 0.85,
    skyZenith: '#3d4a86',
    skyHorizon: '#ff9a6a',
    skyGlow: '#ffc27a',
    sunDisc: 1,
    moonDisc: 0,
    stars: 0.12,
    aurora: 0,
    clouds: 0.75,
    cloudColor: '#ffb08a',
    fogColor: '#c98f87',
    fogDensity: 0.0055,
    waterShallow: '#5c6f55',
    waterDeep: '#22394a',
    waterAbsorb: 0.22,
    waterReflect: 1.1,
    waterSpec: 1.3,
    bloom: 0.55,
    exposure: 1.0,
    lantern: 0.35,
    cue: 0.65,
    mist: 1,
    fireflies: 0.25,
    dragonflies: 0,
    night: 0.35,
    underwaterLift: 0.08,
  },
  night: {
    sunDir: [0.3, 0.45, -0.85],
    lightColor: '#a9c1ff',
    lightIntensity: 0.55,
    hemiSky: '#2b3d66',
    hemiGround: '#101418',
    hemiIntensity: 0.55,
    skyZenith: '#050a1a',
    skyHorizon: '#1b2a4a',
    skyGlow: '#c9d8ff',
    sunDisc: 0,
    moonDisc: 1,
    stars: 1,
    aurora: 0.55,
    clouds: 0.15,
    cloudColor: '#4a5878',
    fogColor: '#121c30',
    fogDensity: 0.0062,
    waterShallow: '#2d4a4c',
    waterDeep: '#0b1d2a',
    waterAbsorb: 0.2,
    waterReflect: 0.7,
    waterSpec: 1.6,
    bloom: 0.75,
    exposure: 1.15,
    lantern: 1,
    cue: 1.0,
    mist: 0.35,
    fireflies: 1,
    dragonflies: 0,
    night: 1,
    underwaterLift: 0.3,
  },
};

/** Duration of a time-of-day transition, seconds. */
export const TOD_TWEEN = 1.5;
