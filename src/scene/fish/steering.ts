/**
 * Lightweight steering: wander, separation, schooling, boundary + lakebed + obstacle avoidance.
 * Fish turn with a limited yaw rate and clamped pitch, so they never snap or flip.
 */
import * as THREE from 'three';
import type { Box, Obstacle } from '../layout';
import type { Behaviour } from './species';

export interface Agent {
  id: string;
  species: string;
  behaviour: Behaviour;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  pitch: number;
  roll: number;
  yawRate: number;
  radius: number;
  cruise: number;
  zone: Box;
  depthPref: [number, number];
  wander: number;
  wanderV: number;
  /** Ambusher state machine */
  mode: 'cruise' | 'hover' | 'dart';
  modeTime: number;
  dartDir: THREE.Vector3;
  /** True while returning to its zone after a release (no hard clamping). */
  returning: boolean;
  /** Externally controlled (catch choreography). */
  controlled: boolean;
  hoverSlow: number;
  speedMul: number;
  seed: number;
}

export interface SteerContext {
  agents: Agent[];
  obstacles: Obstacle[];
  lakeDepth: (x: number, z: number) => number;
  /** Optional point other fish should drift away from (active catch). */
  avoid?: THREE.Vector3 | null;
  /** Camera position, for "turn slightly toward the camera" on hover. */
  camera?: THREE.Vector3;
  cover?: THREE.Vector3[];
}

const tmp = new THREE.Vector3();
const tmp2 = new THREE.Vector3();
const force = new THREE.Vector3();

export function createAgent(
  init: Pick<Agent, 'id' | 'species' | 'behaviour' | 'radius' | 'cruise' | 'zone' | 'depthPref'> & { seed: number; pos: THREE.Vector3 },
): Agent {
  const yaw = init.seed * 6.283;
  return {
    ...init,
    pos: init.pos.clone(),
    vel: new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(init.cruise),
    yaw,
    pitch: 0,
    roll: 0,
    yawRate: 0,
    wander: yaw,
    wanderV: 0,
    mode: 'cruise',
    modeTime: 2 + init.seed * 4,
    dartDir: new THREE.Vector3(1, 0, 0),
    returning: false,
    controlled: false,
    hoverSlow: 0,
    speedMul: 1,
    seed: init.seed,
  };
}

function inside(b: Box, p: THREE.Vector3, m = 0) {
  return (
    p.x > b.min.x + m && p.x < b.max.x - m && p.y > b.min.y + m && p.y < b.max.y - m && p.z > b.min.z + m && p.z < b.max.z - m
  );
}

function boundaryForce(a: Agent, out: THREE.Vector3) {
  const b = a.zone;
  const m = 1.2;
  const k = 1.4;
  const p = a.pos;
  if (p.x < b.min.x + m) out.x += k * (b.min.x + m - p.x);
  if (p.x > b.max.x - m) out.x -= k * (p.x - (b.max.x - m));
  if (p.z < b.min.z + m) out.z += k * (b.min.z + m - p.z);
  if (p.z > b.max.z - m) out.z -= k * (p.z - (b.max.z - m));
  const h = b.max.y - b.min.y;
  const lo = b.min.y + h * a.depthPref[0];
  const hi = b.min.y + h * a.depthPref[1];
  if (p.y < lo) out.y += 0.8 * (lo - p.y);
  if (p.y > hi) out.y -= 0.8 * (p.y - hi);
}

/** One steering step. Skips agents under external control. */
export function stepAgent(a: Agent, ctx: SteerContext, dt: number, t: number) {
  if (a.controlled || dt <= 0) return;
  force.set(0, 0, 0);

  // --- behaviour-specific desired velocity ---
  let speed = a.cruise * a.speedMul;
  a.modeTime -= dt;
  if (a.behaviour === 'ambusher') {
    if (a.mode === 'cruise' || (a.mode === 'dart' && a.modeTime <= 0)) {
      a.mode = 'hover';
      a.modeTime = 3 + ((Math.sin(t * 1.7 + a.seed * 40) + 1) / 2) * 4;
    } else if (a.mode === 'hover' && a.modeTime <= 0) {
      a.mode = 'dart';
      a.modeTime = 0.65;
      const ang = a.yaw + (Math.sin(t * 3.1 + a.seed * 10) * 0.9);
      a.dartDir.set(Math.cos(ang), 0, -Math.sin(ang));
      // dart toward the zone centre if near an edge
      tmp.addVectors(a.zone.min, a.zone.max).multiplyScalar(0.5).sub(a.pos).setY(0);
      if (!inside(a.zone, a.pos, 2.5)) a.dartDir.lerp(tmp.normalize(), 0.7).normalize();
    }
    if (a.mode === 'hover') speed = 0.035;
    else speed = 2.4 * Math.max(a.modeTime / 0.65, 0.25);
  }

  // Wander: smoothly varying heading
  a.wanderV += (Math.sin(t * 0.37 + a.seed * 17) * 0.6 + Math.sin(t * 0.13 + a.seed * 5) * 0.4) * dt * 0.9;
  a.wanderV *= 0.97;
  a.wander += a.wanderV * dt;
  const wy = Math.sin(t * 0.21 + a.seed * 9) * 0.12;
  tmp.set(Math.cos(a.wander), wy, -Math.sin(a.wander));
  if (a.behaviour === 'ambusher' && a.mode === 'dart') tmp.copy(a.dartDir);
  force.addScaledVector(tmp, speed * 1.2);

  // Bass: drift toward cover (logs, lily pads) now and then
  if (a.behaviour === 'cruiser' && ctx.cover?.length) {
    const c = ctx.cover[Math.floor((t / 14 + a.seed * 3) % ctx.cover.length)];
    tmp.copy(c).sub(a.pos);
    tmp.y = 0;
    const d = tmp.length();
    if (d > 1.5) force.addScaledVector(tmp.normalize(), 0.18);
  }

  // Separation (all) + loose schooling (same species / schooler)
  let nAlign = 0;
  tmp2.set(0, 0, 0);
  for (const o of ctx.agents) {
    if (o === a) continue;
    tmp.subVectors(a.pos, o.pos);
    const d = tmp.length();
    const minD = (a.radius + o.radius) * 1.6;
    if (d < minD && d > 1e-5) force.addScaledVector(tmp.normalize(), ((minD - d) / minD) * 1.8);
    const schools = a.behaviour === 'schooler' || (a.behaviour === 'ambient' && o.species === a.species);
    if (schools && d < 3.5 && !o.controlled) {
      tmp2.add(o.vel);
      nAlign++;
      if (d > 1.2) force.addScaledVector(tmp.normalize(), -0.12);
    }
  }
  if (nAlign) force.addScaledVector(tmp2.divideScalar(nAlign).sub(a.vel), 0.35);

  // Drift away from an active catch
  if (ctx.avoid) {
    tmp.subVectors(a.pos, ctx.avoid);
    tmp.y *= 0.3;
    const d = tmp.length();
    if (d < 3.5 && d > 1e-4) force.addScaledVector(tmp.normalize(), ((3.5 - d) / 3.5) * 0.9);
  }

  // Obstacles: look ahead along velocity
  const look = a.radius + 0.9;
  for (const ob of ctx.obstacles) {
    tmp.set(ob.x, ob.y, ob.z).sub(a.pos);
    const d = tmp.length();
    const r = ob.r + a.radius;
    if (d < r + look) {
      const push = (r + look - d) / look;
      force.addScaledVector(tmp.normalize(), -push * 2.2);
    }
  }

  // Lakebed and surface
  const floor = -ctx.lakeDepth(a.pos.x, a.pos.z) + 0.35 + a.radius * 0.5;
  if (a.pos.y < floor + 0.4) force.y += (floor + 0.4 - a.pos.y) * 3;
  if (a.pos.y > -0.32) force.y -= (a.pos.y + 0.32) * 3;

  boundaryForce(a, force);

  // Hover: slow down and turn slightly toward the camera
  if (a.hoverSlow > 0.01) {
    force.multiplyScalar(1 - a.hoverSlow * 0.85);
    if (ctx.camera) {
      tmp.subVectors(ctx.camera, a.pos).setY(0).normalize();
      force.addScaledVector(tmp, 0.12 * a.hoverSlow);
    }
  }

  // Integrate
  const maxSpeed = a.behaviour === 'ambusher' && a.mode === 'dart' ? 2.6 : a.cruise * a.speedMul * 1.6 + 0.05;
  const steer = force.sub(a.vel).clampLength(0, a.behaviour === 'ambusher' ? 4 : 0.9);
  a.vel.addScaledVector(steer, dt * 1.6);
  const minSpeed = a.behaviour === 'ambusher' ? 0.02 : a.cruise * 0.35 * (1 - a.hoverSlow * 0.8);
  const sp = a.vel.length();
  if (sp > maxSpeed * (1 - a.hoverSlow * 0.85) + 0.02) a.vel.multiplyScalar((maxSpeed * (1 - a.hoverSlow * 0.85) + 0.02) / sp);
  else if (sp < minSpeed && sp > 1e-5) a.vel.multiplyScalar(minSpeed / sp);
  // keep mostly horizontal (no steep pitch)
  const hs = Math.hypot(a.vel.x, a.vel.z);
  a.vel.y = THREE.MathUtils.clamp(a.vel.y, -hs * 0.3 - 0.02, hs * 0.3 + 0.02);
  a.pos.addScaledVector(a.vel, dt);

  // Hard constraints: never inside obstacles / each other / the lakebed
  for (const ob of ctx.obstacles) {
    tmp.subVectors(a.pos, tmp2.set(ob.x, ob.y, ob.z));
    const d = tmp.length();
    const r = ob.r * 0.75 + a.radius * 0.6;
    if (d < r && d > 1e-5) a.pos.addScaledVector(tmp.normalize(), r - d);
  }
  for (const o of ctx.agents) {
    if (o === a) continue;
    tmp.subVectors(a.pos, o.pos);
    const d = tmp.length();
    const r = (a.radius + o.radius) * 0.75;
    if (d < r && d > 1e-5) a.pos.addScaledVector(tmp.normalize(), (r - d) * 0.5);
  }
  const hardFloor = -ctx.lakeDepth(a.pos.x, a.pos.z) + 0.25;
  if (a.pos.y < hardFloor) a.pos.y = hardFloor;
  if (a.pos.y > -0.2) a.pos.y = -0.2;
  if (a.returning) {
    if (inside(a.zone, a.pos, 0.4)) a.returning = false;
  } else {
    const b = a.zone;
    a.pos.x = THREE.MathUtils.clamp(a.pos.x, b.min.x, b.max.x);
    a.pos.z = THREE.MathUtils.clamp(a.pos.z, b.min.z, b.max.z);
    a.pos.y = THREE.MathUtils.clamp(a.pos.y, b.min.y - 0.2, b.max.y + 0.15);
  }

  orient(a, dt);
}

/** Smooth orientation from velocity with limited turn rate. */
export function orient(a: Agent, dt: number, forceYaw?: number) {
  const hs = Math.hypot(a.vel.x, a.vel.z);
  let target = a.yaw;
  if (forceYaw !== undefined) target = forceYaw;
  else if (hs > 0.025) target = Math.atan2(-a.vel.z, a.vel.x);
  let dy = target - a.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  const maxRate = a.behaviour === 'ambusher' ? 5 : a.behaviour === 'ancient' ? 0.7 : 1.8;
  const want = THREE.MathUtils.clamp(dy * 3, -maxRate, maxRate);
  a.yawRate += (want - a.yawRate) * Math.min(1, dt * 5);
  a.yaw += a.yawRate * dt;
  const sp = a.vel.length();
  const targetPitch = sp > 0.02 ? THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp(a.vel.y / sp, -1, 1)), -0.35, 0.35) : 0;
  a.pitch += (targetPitch - a.pitch) * Math.min(1, dt * 3);
  a.roll += (THREE.MathUtils.clamp(-a.yawRate * 0.12, -0.25, 0.25) - a.roll) * Math.min(1, dt * 3);
}
