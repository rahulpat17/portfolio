/** Procedural geometry helpers. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export { rng } from '../lib/rng';
import { rng } from '../lib/rng';

function hashNoise3(x: number, y: number, z: number) {
  return (
    Math.sin(x * 1.7 + y * 3.1 + z * 2.3) * 0.5 +
    Math.sin(x * 4.3 - y * 2.2 + z * 5.1) * 0.25 +
    Math.sin(-x * 7.9 + y * 6.7 + z * 8.3) * 0.125
  );
}

/** Weathered granite boulder: displaced icosahedron with pink-grey vertex colour variation. */
export function graniteGeometry(seed: number, detail = 3, flat = 0.55): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const r = rng(seed);
  const ox = r() * 10;
  const oy = r() * 10;
  const base = new THREE.Color('#9c8a86');
  const pink = new THREE.Color('#b58f86');
  const grey = new THREE.Color('#77736f');
  const lichen = new THREE.Color('#8f9470');
  const v = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = hashNoise3(v.x * 1.3 + ox, v.y * 1.3 + oy, v.z * 1.3);
    const n2 = hashNoise3(v.x * 4 + oy, v.y * 4, v.z * 4 + ox);
    v.multiplyScalar(1 + n * 0.28 + n2 * 0.06);
    v.y *= flat;
    if (v.y < -0.1) v.y *= 0.6; // flatter underside
    pos.setXYZ(i, v.x, v.y, v.z);
    c.copy(base).lerp(pink, THREE.MathUtils.clamp(0.5 + n2, 0, 1) * 0.6).lerp(grey, THREE.MathUtils.clamp(-n, 0, 1) * 0.7);
    if (v.y > 0.2 && n2 > 0.15) c.lerp(lichen, 0.35);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

function colorize(g: THREE.BufferGeometry, color: THREE.Color, jitter = 0, seed = 1) {
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const j = 1 + (r() - 0.5) * jitter;
    arr.set([color.r * j, color.g * j, color.b * j], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function nonIndexed(g: THREE.BufferGeometry) {
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('uv');
  return out;
}

/** Black spruce: tall, narrow, slightly ragged spire. Height 1. */
export function spruceGeometry(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  const trunk = new THREE.CylinderGeometry(0.012, 0.022, 0.25, 5);
  trunk.translate(0, 0.125, 0);
  parts.push(colorize(nonIndexed(trunk), new THREE.Color('#3b2c22')));
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const rad = 0.13 * (1 - t) * (0.8 + r() * 0.4) + 0.025;
    const h = 0.2 + r() * 0.05;
    const cone = new THREE.ConeGeometry(rad, h, 6, 1);
    cone.translate((r() - 0.5) * 0.02, 0.15 + t * 0.78 + h / 2, (r() - 0.5) * 0.02);
    parts.push(colorize(nonIndexed(cone), new THREE.Color('#1d3324'), 0.25, seed + i));
  }
  const tip = new THREE.ConeGeometry(0.02, 0.12, 5);
  tip.translate(0, 1.0, 0);
  parts.push(colorize(nonIndexed(tip), new THREE.Color('#1f3a27')));
  const g = mergeGeometries(parts)!;
  g.computeVertexNormals();
  return g;
}

/** Eastern white pine: tall trunk with layered, wind-swept horizontal tufts. Height 1. */
export function whitePineGeometry(seed: number): THREE.BufferGeometry {
  const r = rng(seed);
  const parts: THREE.BufferGeometry[] = [];
  const lean = (r() - 0.3) * 0.08;
  const trunk = new THREE.CylinderGeometry(0.012, 0.028, 0.95, 6);
  trunk.translate(0, 0.475, 0);
  trunk.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, lean, 0, 0, 0));
  parts.push(colorize(nonIndexed(trunk), new THREE.Color('#4a3a2e')));
  const tufts = 5 + Math.floor(r() * 2);
  for (let i = 0; i < tufts; i++) {
    const t = i / tufts;
    const y = 0.38 + t * 0.6;
    const side = 0.04 + r() * 0.06; // windswept: tufts push toward +x
    const s = new THREE.SphereGeometry(1, 7, 4);
    s.scale(0.11 + (1 - t) * 0.08 + r() * 0.04, 0.035 + r() * 0.02, 0.08 + r() * 0.05);
    s.translate(side + lean * y, y, (r() - 0.5) * 0.06);
    parts.push(colorize(nonIndexed(s), new THREE.Color('#2b4a33'), 0.3, seed * 7 + i));
  }
  const g = mergeGeometries(parts)!;
  g.computeVertexNormals();
  return g;
}

/** Simple cedar-strip style canoe hull, length 1 along X, open top. */
export function canoeGeometry(): THREE.BufferGeometry {
  const segU = 40;
  const segV = 12;
  const positions: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    const x = u - 0.5;
    const w = 0.09 * Math.pow(Math.max(1 - Math.pow(x * 2, 2), 0), 0.55);
    const rise = Math.pow(Math.abs(x * 2), 4) * 0.05; // ends sweep up
    for (let j = 0; j <= segV; j++) {
      const a = (j / segV) * Math.PI; // 0..PI around the hull bottom
      const y = -Math.sin(a) * 0.055 * (0.35 + 0.65 * (w / 0.09)) + rise;
      const z = Math.cos(a) * w;
      positions.push(x, y + 0.055, z);
    }
  }
  for (let i = 0; i < segU; i++)
    for (let j = 0; j < segV; j++) {
      const a = i * (segV + 1) + j;
      const b = a + segV + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export { mergeGeometries };
