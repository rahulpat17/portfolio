/** Mutable per-frame scene data shared between components (no React re-renders). */
import * as THREE from 'three';
import { SU } from './env/environment';
import type { Agent } from './fish/steering';
import type { Anchors } from './catchChoreo';
import { sceneBridge } from '../lib/sceneBridge';

export const refs = {
  rodTip: new THREE.Vector3(-3, 2.8, -1.5),
  /** Where the fisherman's left hand holds a landed fish (world). */
  hold: new THREE.Vector3(-3.2, 1.7, -0.8),
  lure: new THREE.Vector3(-3, 2, -1.5),
  /** Mouth of the fish currently on the line (world). */
  mouth: new THREE.Vector3(),
  /** Point where the lure lands for the current cast. */
  lureTarget: new THREE.Vector3(),
  agents: new Map<string, Agent>(),
  camera: null as THREE.PerspectiveCamera | null,
  canvasRect: null as DOMRect | null,
  /** Anchors of the current catch (set by the fish school). */
  anchors: null as Anchors | null,
  /** Camera nudge impulse (decays in the camera rig). */
  shake: 0,
};

// ---------- water FX bus ----------

let rippleIdx = 0;
export function ripple(x: number, z: number, strength = 1) {
  const r = SU.uRipples.value[rippleIdx];
  r.set(x, z, SU.uTime.value, strength);
  rippleIdx = (rippleIdx + 1) % SU.uRipples.value.length;
}

export interface SplashEvent {
  pos: THREE.Vector3;
  size: number;
}
const splashListeners = new Set<(e: SplashEvent) => void>();
export function onSplash(fn: (e: SplashEvent) => void) {
  splashListeners.add(fn);
  return () => splashListeners.delete(fn);
}
export function splash(pos: THREE.Vector3, size = 1, withRipple = true) {
  for (const l of splashListeners) l({ pos: pos.clone(), size });
  if (withRipple) ripple(pos.x, pos.z, Math.min(1.6, 0.6 + size * 0.5));
}

/** Project a world point to CSS pixels relative to the canvas. */
export function toScreen(p: THREE.Vector3, out = { x: 0, y: 0, visible: false }) {
  const cam = refs.camera;
  const rect = refs.canvasRect;
  if (!cam || !rect) return out;
  const v = p.clone().project(cam);
  out.x = rect.left + (v.x * 0.5 + 0.5) * rect.width;
  out.y = rect.top + (-v.y * 0.5 + 0.5) * rect.height;
  out.visible = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05;
  return out;
}

// Register the UI bridge (the UI never imports three.js directly).
const lifted = new THREE.Vector3();
sceneBridge.fishScreen = (id, lift = 0) => {
  const a = refs.agents.get(id);
  if (!a) return null;
  return toScreen(lifted.copy(a.pos).setY(a.pos.y + lift), { x: 0, y: 0, visible: false });
};
sceneBridge.fishDistance = (id) => {
  const a = refs.agents.get(id);
  return a && refs.camera ? a.pos.distanceTo(refs.camera.position) : Infinity;
};
sceneBridge.fishIds = () => [...refs.agents.keys()];
