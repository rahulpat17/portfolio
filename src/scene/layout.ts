/** World layout: one place for every important coordinate. Y is up, water surface at y = 0, the lake opens toward -Z. */
import * as THREE from 'three';

export const DOCK = {
  x: -3.4,
  zStart: 15,
  zEnd: -0.8,
  width: 2.1,
  top: 0.62,
};

/** Where the fisherman stands (feet), facing -Z. */
export const FISHERMAN_POS = new THREE.Vector3(DOCK.x + 0.15, DOCK.top, -0.15);

/** Water point below the rod where fish are reeled to. */
export const LANDING = new THREE.Vector3(DOCK.x + 0.6, -0.15, DOCK.zEnd - 1.3);

export interface Box {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

/** Section fish stay inside this middle-distance volume so they are always clickable. */
export const CLICK_ZONE: Box = {
  min: new THREE.Vector3(-1.5, -1.6, -14.5),
  max: new THREE.Vector3(8.5, -0.5, -4.5),
};

/**
 * Most ambient fish crowd the clear, shallow water just off the end of the dock, in front of the fisherman.
 * The box stays on screen for both camera presets and clear of the fish lists on the left.
 */
export const AMBIENT_NEAR_ZONE: Box = {
  min: new THREE.Vector3(-4.2, -1.9, -7.5),
  max: new THREE.Vector3(4.5, -0.4, -2.6),
};

/** The rest roam farther out, but stay shallow, on screen, and close enough to read clearly through the water. */
export const AMBIENT_ZONE: Box = {
  min: new THREE.Vector3(-4.5, -2.1, -17),
  max: new THREE.Vector3(8, -0.45, -6),
};

/** Lakebed depth (positive metres) at a point. Deterministic, cheap, used by geometry and steering. */
export function lakeDepth(x: number, z: number): number {
  let d = z > 0 ? 2.2 - z * 0.13 : 2.2 + Math.min(-z * 0.14, 9);
  // The granite point on the left shallows out toward its shore.
  const left = THREE.MathUtils.clamp((x + 24) / 11, 0.03, 1);
  d *= z < 8 && z > -55 ? left : 1;
  // Gentle undulation
  d += Math.sin(x * 0.31 + z * 0.17) * 0.22 + Math.sin(x * 0.07 - z * 0.23) * 0.3;
  return Math.max(d, 0.15);
}

const SAND = new THREE.Color('#b9a57e');
const SILT = new THREE.Color('#6b6248');
const WEED = new THREE.Color('#5a6a3f');
const PEBBLE = new THREE.Color('#8a8070');

/** Lakebed colour at a point (shared by the lakebed and the underwater skirts of the shoreline). */
export function lakebedColor(x: number, z: number, d: number, out: THREE.Color): THREE.Color {
  const n = Math.sin(x * 0.9 + Math.sin(z * 0.7) * 2) * 0.5 + Math.sin(z * 1.3 - x * 0.4) * 0.5;
  return out
    .copy(SAND)
    .lerp(SILT, THREE.MathUtils.smoothstep(d, 1.5, 6))
    .lerp(WEED, THREE.MathUtils.clamp(n, 0, 1) * 0.35)
    .lerp(PEBBLE, THREE.MathUtils.clamp(-n - 0.3, 0, 1) * 0.5);
}

export interface Obstacle {
  x: number;
  y: number;
  z: number;
  r: number;
}

/** Things fish steer around: dock pilings, sunken logs, boulders (approximated by spheres). */
export const OBSTACLES: Obstacle[] = [];
for (let z = DOCK.zEnd + 0.3; z < 6; z += 2.4) {
  OBSTACLES.push({ x: DOCK.x - DOCK.width / 2 + 0.15, y: -1, z, r: 0.7 });
  OBSTACLES.push({ x: DOCK.x + DOCK.width / 2 - 0.15, y: -1, z, r: 0.7 });
}

export const LOGS = [
  { x: 6.5, z: -9.5, rotY: 0.6, len: 5.5, r: 0.22 },
  { x: -6.8, z: -6.0, rotY: -1.1, len: 4.2, r: 0.18 },
  { x: 2.0, z: -20.5, rotY: 1.9, len: 6.5, r: 0.25 },
];
for (const l of LOGS) {
  const y = -lakeDepth(l.x, l.z) + l.r;
  const n = Math.ceil(l.len / 1.2);
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1) - 0.5) * l.len;
    OBSTACLES.push({ x: l.x + Math.cos(l.rotY) * t, y, z: l.z - Math.sin(l.rotY) * t, r: l.r + 0.5 });
  }
}

export const BOULDERS = [
  { x: -8.5, z: -12, s: 1.1 },
  { x: 11, z: -4, s: 0.9 },
  { x: 4.5, z: -2.5, s: 0.6 },
  { x: -2, z: -24, s: 1.4 },
  { x: 13, z: -18, s: 1.2 },
];
for (const b of BOULDERS) OBSTACLES.push({ x: b.x, y: -lakeDepth(b.x, b.z) + b.s * 0.4, z: b.z, r: b.s + 0.4 });

/** Lily pad clusters (near the dock and the left shallows). */
export const LILY_CLUSTERS = [
  { x: -7.2, z: -1.5, r: 2.6, n: 26 },
  { x: -0.4, z: 3.5, r: 1.6, n: 12 },
  { x: -9.5, z: -9, r: 2.2, n: 16 },
  { x: 7.5, z: -1.0, r: 1.6, n: 10 },
];

/** Camera presets (landscape vs portrait). */
export const CAMERA = {
  landscape: { pos: new THREE.Vector3(-2.6, 4.0, 5.0), target: new THREE.Vector3(0.9, -0.35, -10.5), fov: 44 },
  portrait: { pos: new THREE.Vector3(-0.6, 10.5, 10.5), target: new THREE.Vector3(1.4, -1.2, -8.8), fov: 62 },
};
