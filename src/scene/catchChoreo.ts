/** Choreography of the hooked fish and the lure through each phase of the catch. */
import * as THREE from 'three';
import type { FishingState } from '../state/fishingMachine';
import { LANDING } from './layout';
import { refs } from './sceneRefs';

export interface Anchors {
  start: THREE.Vector3;
  startYaw: number;
  lureLand: THREE.Vector3;
  hookPos: THREE.Vector3;
  releaseDir: THREE.Vector3;
}

export interface FishPose {
  pos: THREE.Vector3;
  yaw: number;
  pitch: number;
  roll: number;
  amp: number;
  freq: number;
  bend: number;
}

export const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeIn = (x: number) => x * x * x;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

export function makeAnchors(start: THREE.Vector3, yaw: number): Anchors {
  const fwd = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const lureLand = new THREE.Vector3(start.x, 0, start.z).addScaledVector(fwd, 0.6);
  // Keep the lure out of the dock and inside a sensible casting range
  lureLand.z = Math.min(lureLand.z, -3);
  const hookPos = lureLand.clone().setY(-0.22);
  const releaseDir = new THREE.Vector3(start.x - LANDING.x, 0, start.z - LANDING.z).normalize();
  return { start: start.clone(), startYaw: yaw, lureLand, hookPos, releaseDir };
}

/** Yaw that shows the fish broadside to the camera (head toward screen-left). */
export function broadsideYaw(): number {
  const cam = refs.camera;
  if (!cam) return Math.PI;
  const right = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  return Math.atan2(right.z, -right.x);
}

const yawTo = (from: THREE.Vector3, to: THREE.Vector3) => Math.atan2(-(to.z - from.z), to.x - from.x);

function lerpAngle(a: number, b: number, t: number) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
}

const v1 = new THREE.Vector3();
const v2 = new THREE.Vector3();

export function fishPose(state: FishingState, p: number, a: Anchors, t: number, out: FishPose): FishPose {
  out.pitch = 0;
  out.roll = 0;
  out.bend = 0;
  const lureYaw = yawTo(a.start, a.lureLand);
  switch (state) {
    case 'targeting':
    case 'casting': {
      const turn = state === 'targeting' ? easeInOut(p) * 0.6 : 0.6 + 0.4 * easeInOut(p);
      out.pos.copy(a.start);
      out.pos.y += Math.sin(t * 1.3) * 0.02;
      out.pos.x += Math.sin(t * 0.7) * 0.03;
      if (state === 'casting' && p > 0.7) {
        v1.set(a.lureLand.x, a.start.y + 0.15, a.lureLand.z);
        out.pos.lerp(v1, easeInOut((p - 0.7) / 0.3) * 0.35);
      }
      out.yaw = lerpAngle(a.startYaw, lureYaw, turn);
      out.amp = 0.025;
      out.freq = 4;
      break;
    }
    case 'hooked': {
      v1.set(a.lureLand.x, a.start.y + 0.15, a.lureLand.z).lerp(a.start, 0.65);
      out.pos.copy(v1).lerp(a.hookPos, easeOut(clamp01(p / 0.35)));
      const thrash = clamp01((p - 0.3) / 0.7);
      out.pos.x += Math.sin(t * 22) * 0.06 * thrash;
      out.yaw = lureYaw + Math.sin(t * 18) * 0.5 * thrash;
      out.pitch = 0.25 * (1 - thrash);
      out.amp = 0.12;
      out.freq = 15;
      break;
    }
    case 'reeling': {
      const e = easeInOut(p);
      out.pos.copy(a.hookPos).lerp(LANDING, e);
      const dir = v2.subVectors(LANDING, a.hookPos).setY(0).normalize();
      const perp = v1.set(-dir.z, 0, dir.x);
      const fight = Math.pow(1 - p, 0.6);
      out.pos.addScaledVector(perp, Math.sin(t * 7.5) * 0.55 * fight);
      out.pos.y = THREE.MathUtils.lerp(-0.24, -0.1, e) + Math.max(0, Math.sin(t * 5.2)) * 0.08 * fight;
      // fish faces away from the pull and thrashes
      out.yaw = yawTo(LANDING, a.hookPos) + Math.sin(t * 7.5 + 1.2) * 0.7 * fight;
      out.roll = Math.sin(t * 9) * 0.3 * fight;
      out.amp = 0.14;
      out.freq = 16;
      out.bend = Math.sin(t * 7.5 + 0.5) * 0.08 * fight;
      break;
    }
    case 'landed': {
      const e = easeInOut(p);
      // arc from the water up into the angler's hand
      v1.copy(LANDING).lerp(refs.hold, 0.5);
      v1.y += 0.6;
      const q = 1 - e;
      out.pos.set(0, 0, 0).addScaledVector(LANDING, q * q).addScaledVector(v1, 2 * q * e).addScaledVector(refs.hold, e * e);
      out.yaw = lerpAngle(yawTo(LANDING, a.hookPos), broadsideYaw(), e);
      out.roll = (1 - e) * Math.sin(t * 10) * 0.4;
      out.amp = 0.1;
      out.freq = 11;
      break;
    }
    case 'panelOpen': {
      out.pos.copy(refs.hold);
      out.yaw = broadsideYaw();
      out.amp = 0.03 + Math.max(0, Math.sin(t * 0.9)) * 0.05;
      out.freq = 7;
      break;
    }
    case 'releasing': {
      const entry = v1.copy(LANDING).setY(-0.12);
      if (p < 0.45) {
        const e = easeInOut(p / 0.45);
        out.pos.copy(refs.hold).lerp(entry, e);
        out.yaw = lerpAngle(broadsideYaw(), yawTo(entry, entry.clone().add(a.releaseDir)), e);
        out.pitch = -0.4 * e;
        out.amp = 0.05;
        out.freq = 8;
      } else {
        const e = (p - 0.45) / 0.55;
        out.pos.copy(entry).addScaledVector(a.releaseDir, Math.pow(e, 1.5) * 3.2);
        out.pos.y = THREE.MathUtils.lerp(-0.12, -0.85, easeOut(e));
        out.yaw = yawTo(entry, entry.clone().add(a.releaseDir));
        out.pitch = -0.2 * (1 - e);
        out.amp = 0.16 * (1 - e) + 0.05;
        out.freq = 13;
      }
      break;
    }
    default:
      out.pos.copy(a.start);
      out.yaw = a.startYaw;
      out.amp = 0.04;
      out.freq = 5;
  }
  return out;
}

/** Where the lure should be, or null when it dangles freely from the rod tip. */
export function lurePosition(state: FishingState, p: number, a: Anchors | null, out: THREE.Vector3): THREE.Vector3 | null {
  if (!a) return null;
  switch (state) {
    case 'casting': {
      if (p < 0.38) return null;
      const tt = easeOut((p - 0.38) / 0.62);
      const p0 = refs.rodTip;
      const mid = v2.copy(p0).lerp(a.lureLand, 0.5);
      mid.y += 3.2;
      const q = 1 - tt;
      return out.set(0, 0, 0).addScaledVector(p0, q * q).addScaledVector(mid, 2 * q * tt).addScaledVector(a.lureLand, tt * tt);
    }
    case 'hooked':
      if (p < 0.33) return out.copy(a.lureLand).setY(Math.sin(p * 40) * 0.015);
      return out.copy(refs.mouth);
    case 'reeling':
    case 'landed':
    case 'panelOpen':
      return out.copy(refs.mouth);
    case 'releasing':
      return p < 0.45 ? out.copy(refs.mouth) : null;
    default:
      return null;
  }
}
