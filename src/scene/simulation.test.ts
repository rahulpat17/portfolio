import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createAgent, stepAgent } from './fish/steering';
import { Rope } from './fisherman/rope';
import { CLICK_ZONE, OBSTACLES, lakeDepth } from './layout';

describe('fishing line (Verlet rope)', () => {
  it('never stretches beyond its rest length, even when the end races away', () => {
    const tip = new THREE.Vector3(0, 3, 0);
    const end = new THREE.Vector3(0, 2, -1);
    const rope = new Rope(24, tip, 1);
    for (let i = 0; i < 400; i++) {
      end.z -= 0.05; // lure flying out
      end.y = Math.sin(i * 0.1) * 0.5;
      tip.x = Math.sin(i * 0.3) * 0.2; // rod tip jiggles
      rope.step(1 / 60, tip, end, tip.distanceTo(end) * 1.05);
      expect(rope.maxSegmentStretch()).toBeLessThan(1.02);
      for (const p of rope.pos) expect(Number.isFinite(p.x + p.y + p.z)).toBe(true);
    }
  });

  it('keeps the dangling lure hanging below the tip', () => {
    const tip = new THREE.Vector3(0, 3, 0);
    const rope = new Rope(24, tip, 0.6);
    for (let i = 0; i < 300; i++) rope.step(1 / 60, tip, null, 0.6);
    const lure = rope.pos[rope.n - 1];
    expect(lure.y).toBeLessThan(tip.y - 0.5);
    expect(Math.abs(lure.x)).toBeLessThan(0.05);
  });
});

describe('fish steering', () => {
  it('section fish stay inside the clickable zone, above the lakebed, without NaNs', () => {
    const agents = Array.from({ length: 5 }, (_, i) =>
      createAgent({
        id: `f${i}`,
        species: i % 2 ? 'northernPike' : 'largemouthBass',
        behaviour: i % 2 ? 'ambusher' : 'cruiser',
        radius: 0.35,
        cruise: 0.4,
        zone: CLICK_ZONE,
        depthPref: [0.3, 0.8],
        seed: i * 0.21 + 0.1,
        pos: new THREE.Vector3(1 + i * 1.5, -1, -8 - i),
      }),
    );
    const ctx = { agents, obstacles: OBSTACLES, lakeDepth };
    let t = 0;
    for (let i = 0; i < 60 * 90; i++) {
      t += 1 / 60;
      for (const a of agents) stepAgent(a, ctx, 1 / 60, t);
    }
    for (const a of agents) {
      expect(Number.isFinite(a.pos.x + a.pos.y + a.pos.z + a.yaw)).toBe(true);
      expect(a.pos.x).toBeGreaterThanOrEqual(CLICK_ZONE.min.x);
      expect(a.pos.x).toBeLessThanOrEqual(CLICK_ZONE.max.x);
      expect(a.pos.z).toBeGreaterThanOrEqual(CLICK_ZONE.min.z);
      expect(a.pos.z).toBeLessThanOrEqual(CLICK_ZONE.max.z);
      expect(a.pos.y).toBeGreaterThan(-lakeDepth(a.pos.x, a.pos.z));
      expect(a.pos.y).toBeLessThan(0);
      expect(Math.abs(a.pitch)).toBeLessThan(0.4); // never flips
    }
  });

  it('turns smoothly (bounded yaw rate per frame)', () => {
    const a = createAgent({
      id: 'x',
      species: 'walleye',
      behaviour: 'schooler',
      radius: 0.3,
      cruise: 0.4,
      zone: CLICK_ZONE,
      depthPref: [0.3, 0.7],
      seed: 0.5,
      pos: new THREE.Vector3(3, -1, -9),
    });
    const ctx = { agents: [a], obstacles: [], lakeDepth };
    let prev = a.yaw;
    for (let i = 0; i < 2000; i++) {
      stepAgent(a, ctx, 1 / 60, i / 60);
      expect(Math.abs(a.yaw - prev)).toBeLessThan(0.1);
      prev = a.yaw;
    }
  });
});
