/**
 * Procedural fisherman poses (root-local space: feet at origin, facing -Z, right hand = +X).
 * Arms and legs are solved with 2-bone IK from these hand targets, so poses stay compact.
 */
import * as THREE from 'three';
import type { FishingState } from '../../state/fishingMachine';
import { easeInOut } from '../catchChoreo';

export interface Pose {
  hipY: number;
  hipX: number;
  spineX: number;
  spineY: number;
  spineZ: number;
  headX: number;
  headY: number;
  handR: THREE.Vector3;
  handL: THREE.Vector3;
  rodPitch: number;
  rodYaw: number;
}

const P = (o: Omit<Pose, 'handR' | 'handL'> & { handR: [number, number, number]; handL: [number, number, number] }): Pose => ({
  ...o,
  handR: new THREE.Vector3(...o.handR),
  handL: new THREE.Vector3(...o.handL),
});

export const POSES = {
  idle: P({ hipY: 0.95, hipX: 0, spineX: 0.04, spineY: 0, spineZ: 0, headX: 0.12, headY: 0, handR: [0.2, 1.06, -0.3], handL: [0.06, 1.12, -0.46], rodPitch: 0.5, rodYaw: -0.12 }),
  castBack: P({ hipY: 0.95, hipX: 0.03, spineX: -0.1, spineY: 0.28, spineZ: -0.04, headX: 0.05, headY: -0.15, handR: [0.27, 1.63, 0.02], handL: [0.12, 1.36, -0.16], rodPitch: 1.95, rodYaw: -0.1 }),
  castFwd: P({ hipY: 0.94, hipX: -0.02, spineX: 0.14, spineY: -0.12, spineZ: 0.02, headX: 0.1, headY: -0.1, handR: [0.2, 1.42, -0.52], handL: [0.08, 1.22, -0.36], rodPitch: 0.55, rodYaw: -0.1 }),
  follow: P({ hipY: 0.95, hipX: -0.01, spineX: 0.08, spineY: -0.05, spineZ: 0, headX: 0.14, headY: -0.08, handR: [0.2, 1.22, -0.5], handL: [0.06, 1.12, -0.42], rodPitch: 0.32, rodYaw: -0.1 }),
  hookSet: P({ hipY: 0.94, hipX: 0.02, spineX: -0.12, spineY: 0.08, spineZ: 0, headX: 0.1, headY: -0.1, handR: [0.22, 1.45, -0.3], handL: [0.08, 1.3, -0.4], rodPitch: 1.3, rodYaw: -0.1 }),
  reel: P({ hipY: 0.93, hipX: 0.03, spineX: -0.08, spineY: 0.05, spineZ: 0, headX: 0.18, headY: -0.08, handR: [0.22, 1.2, -0.4], handL: [0.14, 1.12, -0.36], rodPitch: 0.85, rodYaw: -0.1 }),
  lift: P({ hipY: 0.95, hipX: 0, spineX: 0.02, spineY: 0.12, spineZ: 0, headX: 0.15, headY: 0.25, handR: [0.3, 1.5, -0.12], handL: [0.08, 1.38, -0.6], rodPitch: 1.45, rodYaw: 0.15 }),
  reach: P({ hipY: 0.82, hipX: 0, spineX: 0.55, spineY: 0.05, spineZ: 0, headX: 0.35, headY: 0, handR: [0.32, 1.25, -0.2], handL: [0.05, 0.55, -0.85], rodPitch: 1.35, rodYaw: 0.2 }),
} satisfies Record<string, Pose>;

export function clonePose(p: Pose): Pose {
  return { ...p, handR: p.handR.clone(), handL: p.handL.clone() };
}

export function lerpPose(a: Pose, b: Pose, t: number, out: Pose): Pose {
  out.hipY = a.hipY + (b.hipY - a.hipY) * t;
  out.hipX = a.hipX + (b.hipX - a.hipX) * t;
  out.spineX = a.spineX + (b.spineX - a.spineX) * t;
  out.spineY = a.spineY + (b.spineY - a.spineY) * t;
  out.spineZ = a.spineZ + (b.spineZ - a.spineZ) * t;
  out.headX = a.headX + (b.headX - a.headX) * t;
  out.headY = a.headY + (b.headY - a.headY) * t;
  out.handR.copy(a.handR).lerp(b.handR, t);
  out.handL.copy(a.handL).lerp(b.handL, t);
  out.rodPitch = a.rodPitch + (b.rodPitch - a.rodPitch) * t;
  out.rodYaw = a.rodYaw + (b.rodYaw - a.rodYaw) * t;
  return out;
}

const scratch = clonePose(POSES.idle);
const scratch2 = clonePose(POSES.idle);

/**
 * Target pose for a machine state at progress p.
 * `aimYaw` is the root-relative yaw toward the fish/lure (for rod and head aim).
 */
export function targetPose(state: FishingState, p: number, aimYaw: number, out: Pose): Pose {
  switch (state) {
    case 'targeting':
      lerpPose(POSES.idle, POSES.idle, 0, out);
      out.headY = aimYaw * 0.8 * easeInOut(p);
      out.rodYaw = POSES.idle.rodYaw + (aimYaw - POSES.idle.rodYaw) * easeInOut(p) * 0.6;
      break;
    case 'casting':
      if (p < 0.35) lerpPose(POSES.idle, POSES.castBack, easeInOut(p / 0.35), out);
      else if (p < 0.5) lerpPose(POSES.castBack, POSES.castFwd, easeInOut((p - 0.35) / 0.15), out);
      else lerpPose(POSES.castFwd, POSES.follow, easeInOut((p - 0.5) / 0.5), out);
      out.rodYaw = aimYaw;
      out.headY = aimYaw * 0.8;
      break;
    case 'hooked':
      lerpPose(POSES.follow, POSES.hookSet, easeInOut(Math.min(1, p / 0.3)), out);
      out.rodYaw = aimYaw;
      out.headY = aimYaw * 0.8;
      break;
    case 'reeling':
      lerpPose(POSES.hookSet, POSES.reel, easeInOut(Math.min(1, p / 0.2)), out);
      out.rodYaw = aimYaw;
      out.spineY = aimYaw * 0.4;
      out.headY = aimYaw * 0.8;
      break;
    case 'landed':
      lerpPose(POSES.reel, POSES.lift, easeInOut(p), out);
      break;
    case 'panelOpen':
      lerpPose(POSES.lift, POSES.lift, 0, out);
      break;
    case 'releasing':
      if (p < 0.45) lerpPose(POSES.lift, POSES.reach, easeInOut(p / 0.45), out);
      else lerpPose(POSES.reach, POSES.idle, easeInOut((p - 0.45) / 0.55), out);
      break;
    default:
      lerpPose(POSES.idle, POSES.idle, 0, out);
  }
  return out;
}

/** Idle life: breathing, weight shift, an occasional hat adjustment and glance across the lake. */
export function applyIdleLife(out: Pose, t: number, amount: number, reduced: boolean) {
  if (amount <= 0) return;
  const k = reduced ? 0.35 : 1;
  out.spineX += Math.sin(t * 1.55) * 0.012 * amount;
  out.hipX += Math.sin(t * 0.33) * 0.03 * amount * k;
  out.spineZ += Math.sin(t * 0.33 + 0.4) * 0.025 * amount * k;
  if (reduced) return;
  // Glance: every ~11 s for 2.6 s
  const g = (t + 3) % 11;
  if (g < 2.6) {
    const w = Math.sin((g / 2.6) * Math.PI);
    const dir = Math.floor((t + 3) / 11) % 2 === 0 ? 1 : -1;
    out.headY += dir * 0.65 * w * w * amount;
    out.headX -= 0.08 * w * amount;
  }
  // Hat adjustment: every ~19 s for 1.8 s (left hand to the cap brim)
  const h = (t + 9) % 19;
  if (h < 1.8) {
    const w = Math.sin((h / 1.8) * Math.PI);
    lerpPose(out, out, 0, scratch);
    scratch2.handL.set(-0.02, 1.76, -0.14);
    out.handL.lerp(scratch2.handL, w * amount);
    out.headX -= 0.06 * w * amount;
  }
}
