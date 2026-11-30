/**
 * Builds a procedural fish (normalized to length 1, snout at +X = 0.5, tail tip at -0.5).
 * Attributes: position, normal, uv, color, aFin (fin flutter weight; negative = flutter in Y).
 * Groups: 0 = body + fins (painted texture), 1 = eyes (vertex colours).
 *
 * UV layout of the painted texture:
 *   body:  u = s (0 snout → 1 tail), v ∈ [0, 0.86] (belly → back, mirrored on both sides)
 *   fins:  v ∈ [0.88, 0.99] (root → edge); u regions below.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { halfWidth, profile, type SpeciesConfig } from './species';

export const FIN_U = {
  dorsal: [0.0, 0.3],
  anal: [0.3, 0.45],
  pectoral: [0.45, 0.6],
  pelvic: [0.6, 0.75],
  extra: [0.75, 0.88],
  tailUpper: [0.9, 0.945],
  tailLower: [0.955, 1.0],
} as const;
export const BODY_V = 0.86;
export const FIN_V0 = 0.88;
export const FIN_V1 = 0.99;

const xOf = (s: number) => 0.5 - s;

class PartBuilder {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  fin: number[] = [];
  tri(
    a: THREE.Vector3,
    b: THREE.Vector3,
    c: THREE.Vector3,
    uva: [number, number],
    uvb: [number, number],
    uvc: [number, number],
    fa: number,
    fb: number,
    fc: number,
    color: THREE.Color = WHITE,
  ) {
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
    for (const [p, t, f] of [
      [a, uva, fa],
      [b, uvb, fb],
      [c, uvc, fc],
    ] as [THREE.Vector3, [number, number], number][]) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.uv.push(t[0], t[1]);
      this.col.push(color.r, color.g, color.b);
      this.fin.push(f);
    }
  }
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aFin', new THREE.Float32BufferAttribute(this.fin, 1));
    return g;
  }
}

const WHITE = new THREE.Color(1, 1, 1);

function body(c: SpeciesConfig, NS = 40, NA = 20): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const sEnd = c.bodyEnd + 0.03;
  for (let i = 0; i <= NS; i++) {
    const t = i / NS;
    const s = sEnd * (t * t * 0.35 + t * 0.65); // denser near the head
    const p = profile(c, s);
    const hw = halfWidth(c, s);
    const hTop = p.top - p.center;
    const hBot = p.center - p.bottom;
    for (let j = 0; j <= NA; j++) {
      const phi = (j / NA) * Math.PI * 2;
      const cy = -Math.cos(phi);
      const sz = Math.sin(phi);
      // slightly squarer sides than an ellipse
      const shaped = Math.sign(cy) * Math.pow(Math.abs(cy), 0.92);
      const y = p.center + (cy > 0 ? shaped * hTop : shaped * hBot);
      const z = Math.sign(sz) * Math.pow(Math.abs(sz), 0.9) * hw;
      positions.push(xOf(s), y, z);
      const v = phi <= Math.PI ? phi / Math.PI : (2 * Math.PI - phi) / Math.PI;
      uvs.push(s, v * BODY_V);
    }
  }
  for (let i = 0; i < NS; i++)
    for (let j = 0; j < NA; j++) {
      const a = i * (NA + 1) + j;
      const b = a + NA + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const ni = g.toNonIndexed();
  const n = ni.attributes.position.count;
  ni.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  ni.setAttribute('aFin', new THREE.Float32BufferAttribute(new Float32Array(n), 1));
  return ni;
}

function finEnvelope(t: number, spiny: boolean, i: number) {
  const env = t < 0.22 ? 0.35 + (t / 0.22) * 0.65 : 1 - ((t - 0.22) / 0.78) * 0.55;
  if (!spiny) return Math.sin(Math.PI * Math.min(1, t * 1.02)) * 0.35 + env * 0.65;
  return env * (i % 2 === 0 ? 1 : 0.8);
}

/** Median fin along the top (dorsal) or bottom (anal). */
function medianFin(pb: PartBuilder, c: SpeciesConfig, f: { start: number; end: number; height: number; spiny?: boolean }, top: boolean, uReg: readonly [number, number]) {
  const m = f.spiny ? 14 : 10;
  const base: THREE.Vector3[] = [];
  const tip: THREE.Vector3[] = [];
  for (let i = 0; i <= m; i++) {
    const t = i / m;
    const s = f.start + t * (f.end - f.start);
    const p = profile(c, s);
    const y0 = top ? p.top - 0.004 : p.bottom + 0.004;
    const h = f.height * finEnvelope(t, !!f.spiny, i);
    base.push(new THREE.Vector3(xOf(s), y0, 0));
    tip.push(new THREE.Vector3(xOf(s) - h * 0.35, y0 + (top ? h : -h), 0));
  }
  for (let i = 0; i < m; i++) {
    const u0 = uReg[0] + (i / m) * (uReg[1] - uReg[0]);
    const u1 = uReg[0] + ((i + 1) / m) * (uReg[1] - uReg[0]);
    pb.tri(base[i], tip[i], base[i + 1], [u0, FIN_V0], [u0, FIN_V1], [u1, FIN_V0], 0, 0.7, 0);
    pb.tri(base[i + 1], tip[i], tip[i + 1], [u1, FIN_V0], [u0, FIN_V1], [u1, FIN_V1], 0, 0.7, 0.7);
  }
}

function caudalFin(pb: PartBuilder, c: SpeciesConfig) {
  const s0 = c.bodyEnd - 0.015;
  const pc = profile(c, s0).center;
  const ph = c.peduncle * 0.9;
  const T = c.tailSize;
  const L = 1 - s0;
  let upperTip: [number, number], lowerTip: [number, number], notch: [number, number];
  switch (c.tail) {
    case 'forked':
      upperTip = [1, T];
      lowerTip = [1, -T];
      notch = [s0 + L * 0.5, 0];
      break;
    case 'emarginate':
      upperTip = [1, T * 0.95];
      lowerTip = [1, -T * 0.95];
      notch = [s0 + L * 0.8, 0];
      break;
    case 'rounded':
      upperTip = [0.97, T * 0.85];
      lowerTip = [0.97, -T * 0.85];
      notch = [1, 0];
      break;
    case 'heterocercal':
      upperTip = [1, T * 1.1];
      lowerTip = [s0 + L * 0.62, -T * 0.62];
      notch = [s0 + L * 0.55, -T * 0.05];
      break;
  }
  const outline: [number, number][] = [];
  const curve = (a: [number, number], b: [number, number], bulge: [number, number], n: number) => {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const mx = (a[0] + b[0]) / 2 + bulge[0];
      const my = (a[1] + b[1]) / 2 + bulge[1];
      outline.push([
        (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0],
        (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * my + t * t * b[1],
      ]);
    }
  };
  const het = c.tail === 'heterocercal';
  curve([s0, ph], upperTip, [-L * 0.1, het ? T * 0.15 : T * 0.12], 7);
  curve(upperTip, notch, [L * 0.05, T * 0.05], 6);
  curve(notch, lowerTip, [L * 0.05, -T * 0.05], 6);
  curve(lowerTip, [s0, -ph], [-L * 0.1, -T * 0.12], 7);
  outline.push([s0, -ph]);
  const center = new THREE.Vector3(xOf(s0 + 0.01), pc, 0);
  const uvFor = (sy: [number, number]): [number, number] => {
    const reg = sy[1] >= 0 ? FIN_U.tailUpper : FIN_U.tailLower;
    const r = Math.min(Math.abs(sy[1]) / (T * 1.1), 1);
    const along = Math.min(Math.max((sy[0] - s0) / L, 0), 1);
    return [reg[0] + r * (reg[1] - reg[0]), FIN_V0 + along * (FIN_V1 - FIN_V0)];
  };
  for (let i = 0; i < outline.length - 1; i++) {
    const a = outline[i];
    const b = outline[i + 1];
    const pa = new THREE.Vector3(xOf(a[0]), pc + a[1], 0);
    const pbv = new THREE.Vector3(xOf(b[0]), pc + b[1], 0);
    const fa = ((a[0] - s0) / L) * 0.5;
    const fb = ((b[0] - s0) / L) * 0.5;
    const cu = uvFor([s0 + 0.01, a[1] * 0.1]);
    pb.tri(center, pa, pbv, [cu[0], FIN_V0], uvFor(a), uvFor(b), 0, fa, fb);
  }
}

/** Paired fin (pectoral / pelvic) as a rounded paddle. */
function pairedFin(pb: PartBuilder, c: SpeciesConfig, s: number, size: number, low: number, dir: THREE.Vector3, uReg: readonly [number, number]) {
  const p = profile(c, s);
  const hw = halfWidth(c, s);
  for (const side of [1, -1]) {
    const y = p.center - (p.center - p.bottom) * low;
    const zz = hw * Math.sqrt(Math.max(0, 1 - low * low)) * 0.92 * side;
    const root = new THREE.Vector3(xOf(s), y, zz);
    const d1 = dir.clone().setZ(dir.z * side).normalize();
    const d2 = new THREE.Vector3(1, 0, 0).cross(d1).normalize();
    if (d2.y < 0) d2.multiplyScalar(-1);
    const n = 8;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const th = -0.75 + (i / n) * 1.5;
      const a = Math.cos(th) * size;
      const b = Math.sin(th) * size * 0.42;
      pts.push(root.clone().addScaledVector(d1, a).addScaledVector(d2, b));
    }
    for (let i = 0; i < n; i++) {
      const u0 = uReg[0] + (i / n) * (uReg[1] - uReg[0]);
      const u1 = uReg[0] + ((i + 1) / n) * (uReg[1] - uReg[0]);
      pb.tri(root, pts[i], pts[i + 1], [(u0 + u1) / 2, FIN_V0], [u0, FIN_V1], [u1, FIN_V1], 0, -1, -1);
    }
  }
}

function tube(pb: PartBuilder, curve: THREE.Vector3[], r0: number, uReg: readonly [number, number], finW = 1) {
  const sides = 4;
  const rings: THREE.Vector3[][] = [];
  for (let i = 0; i < curve.length; i++) {
    const t = i / (curve.length - 1);
    const p = curve[i];
    const tan = curve[Math.min(i + 1, curve.length - 1)].clone().sub(curve[Math.max(i - 1, 0)]).normalize();
    const a = Math.abs(tan.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const n1 = a.clone().cross(tan).normalize();
    const n2 = tan.clone().cross(n1).normalize();
    const r = r0 * (1 - t * 0.85);
    const ring: THREE.Vector3[] = [];
    for (let k = 0; k < sides; k++) {
      const th = (k / sides) * Math.PI * 2;
      ring.push(p.clone().addScaledVector(n1, Math.cos(th) * r).addScaledVector(n2, Math.sin(th) * r));
    }
    rings.push(ring);
  }
  const u = (uReg[0] + uReg[1]) / 2;
  for (let i = 0; i < rings.length - 1; i++) {
    const f0 = (i / (rings.length - 1)) * finW;
    const f1 = ((i + 1) / (rings.length - 1)) * finW;
    for (let k = 0; k < sides; k++) {
      const a = rings[i][k];
      const b = rings[i][(k + 1) % sides];
      const c2 = rings[i + 1][k];
      const d = rings[i + 1][(k + 1) % sides];
      pb.tri(a, c2, b, [u, FIN_V0], [u, FIN_V1], [u, FIN_V0], f0, f1, f0);
      pb.tri(b, c2, d, [u, FIN_V0], [u, FIN_V1], [u, FIN_V1], f0, f1, f1);
    }
  }
}

function barbels(pb: PartBuilder, c: SpeciesConfig) {
  if (!c.barbels) return;
  const L = c.barbelLength;
  const make = (start: THREE.Vector3, dir: THREE.Vector3, len: number, droop: number, r: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      pts.push(start.clone().addScaledVector(dir, len * t).add(new THREE.Vector3(0, -droop * t * t, 0)));
    }
    tube(pb, pts, r, FIN_U.extra, 0.8);
  };
  const s = 0.03;
  const p = profile(c, s);
  const hw = halfWidth(c, s);
  if (c.barbels === 8) {
    for (const side of [1, -1]) {
      // long maxillary barbels from the upper jaw corners
      make(new THREE.Vector3(xOf(s), p.center, hw * 0.9 * side), new THREE.Vector3(-0.55, -0.1, 0.8 * side).normalize(), L, L * 0.25, 0.005);
      // short nasal barbels
      make(new THREE.Vector3(xOf(0.045), p.top * 0.8, hw * 0.5 * side), new THREE.Vector3(0.2, 0.7, 0.4 * side).normalize(), L * 0.25, 0, 0.003);
      // chin barbels
      for (const k of [0.3, 0.75]) {
        make(new THREE.Vector3(xOf(0.05), p.bottom, hw * k * side), new THREE.Vector3(-0.3, -0.9, 0.2 * side).normalize(), L * 0.35, 0, 0.0035);
      }
    }
  } else if (c.id === 'lakeSturgeon') {
    const sb = 0.075;
    const pb2 = profile(c, sb);
    const hwb = halfWidth(c, sb);
    for (const k of [-0.6, -0.2, 0.2, 0.6]) {
      make(new THREE.Vector3(xOf(sb), pb2.bottom + 0.002, hwb * k), new THREE.Vector3(0.1, -1, 0).normalize(), L, 0, 0.0035);
    }
  } else {
    for (const side of [1, -1]) {
      make(new THREE.Vector3(xOf(0.02), p.center, hw * 0.8 * side), new THREE.Vector3(-0.2, -0.6, 0.6 * side).normalize(), L, 0, 0.003);
      make(new THREE.Vector3(xOf(0.035), p.center - 0.005, hw * 0.9 * side), new THREE.Vector3(-0.6, -0.5, 0.5 * side).normalize(), L * 0.6, 0, 0.0025);
    }
  }
}

function scutes(pb: PartBuilder, c: SpeciesConfig) {
  if (!c.scutes) return;
  const add = (pos: THREE.Vector3, outward: THREE.Vector3, size: number) => {
    const up = outward.clone().normalize();
    const fwd = new THREE.Vector3(1, 0, 0);
    const side = up.clone().cross(fwd).normalize();
    const f2 = side.clone().cross(up).normalize();
    const apex = pos.clone().addScaledVector(up, size * 0.9);
    const corners = [
      pos.clone().addScaledVector(f2, size),
      pos.clone().addScaledVector(side, size * 0.6),
      pos.clone().addScaledVector(f2, -size),
      pos.clone().addScaledVector(side, -size * 0.6),
    ];
    const u = (FIN_U.extra[0] + FIN_U.extra[1]) / 2;
    for (let k = 0; k < 4; k++) pb.tri(corners[k], corners[(k + 1) % 4], apex, [u, FIN_V0], [u, FIN_V0], [u, FIN_V1], 0, 0, 0);
  };
  for (let s = 0.16; s < 0.66; s += 0.038) {
    const p = profile(c, s);
    const hw = halfWidth(c, s);
    add(new THREE.Vector3(xOf(s), p.top - 0.002, 0), new THREE.Vector3(0, 1, 0), 0.012);
    for (const side of [1, -1]) {
      add(new THREE.Vector3(xOf(s + 0.015), p.center + (p.top - p.center) * 0.1, hw * 0.98 * side), new THREE.Vector3(0, 0.15, side), 0.009);
      add(new THREE.Vector3(xOf(s + 0.01), p.center - (p.center - p.bottom) * 0.6, hw * 0.8 * side), new THREE.Vector3(0, -0.6, side), 0.007);
    }
  }
}

function eyes(c: SpeciesConfig): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const s = c.eyePos;
  const p = profile(c, s);
  const hw = halfWidth(c, s);
  const y = p.bottom + (p.top - p.bottom) * c.eyeHeight;
  const ry = (y - p.center) / Math.max(y > p.center ? p.top - p.center : p.center - p.bottom, 1e-4);
  const zs = hw * Math.sqrt(Math.max(0.05, 1 - ry * ry));
  const r = c.eyeSize / 2;
  const iris = new THREE.Color(c.colors.eye);
  const pupil = new THREE.Color('#050505');
  for (const side of [1, -1]) {
    const ball = new THREE.SphereGeometry(r, 12, 8);
    ball.scale(1, 1, 0.55);
    ball.translate(xOf(s), y, zs * side * 0.93);
    const pup = new THREE.SphereGeometry(r * 0.55, 10, 6);
    pup.scale(1, 1, 0.5);
    pup.translate(xOf(s), y, zs * side * 0.93 + r * 0.32 * side);
    for (const [g, col] of [
      [ball, iris],
      [pup, pupil],
    ] as [THREE.BufferGeometry, THREE.Color][]) {
      const ni = g.toNonIndexed();
      const n = ni.attributes.position.count;
      const cols = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) cols.set([col.r, col.g, col.b], i * 3);
      ni.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      ni.setAttribute('aFin', new THREE.BufferAttribute(new Float32Array(n), 1));
      parts.push(ni);
    }
  }
  return mergeGeometries(parts)!;
}

const cache = new Map<string, THREE.BufferGeometry>();

export function buildFishGeometry(c: SpeciesConfig): THREE.BufferGeometry {
  const hit = cache.get(c.id);
  if (hit) return hit;
  const pb = new PartBuilder();
  for (const d of c.dorsal) medianFin(pb, c, d, true, FIN_U.dorsal);
  medianFin(pb, c, c.anal, false, FIN_U.anal);
  caudalFin(pb, c);
  pairedFin(pb, c, c.depthPos * 0.62, c.pectoral, 0.45, new THREE.Vector3(-0.8, -0.25, 0.55), FIN_U.pectoral);
  pairedFin(pb, c, c.depthPos + 0.05, c.pelvic, 0.88, new THREE.Vector3(-0.85, -0.4, 0.3), FIN_U.pelvic);
  barbels(pb, c);
  scutes(pb, c);
  const main = mergeGeometries([body(c), pb.build()])!;
  const g = mergeGeometries([main, eyes(c)], true)!;
  g.computeBoundingSphere();
  cache.set(c.id, g);
  return g;
}
