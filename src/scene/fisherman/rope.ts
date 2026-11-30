/**
 * Verlet rope for the fishing line. The first point is pinned to the rod tip; the last point
 * is either pinned (lure in flight / fish on) or free (lure dangling).
 * Rest length is always kept ≥ the endpoint distance, so the line never stretches.
 */
import * as THREE from 'three';

export class Rope {
  readonly n: number;
  pos: THREE.Vector3[];
  prev: THREE.Vector3[];
  length: number;
  private tmp = new THREE.Vector3();

  constructor(segments: number, start: THREE.Vector3, length: number) {
    this.n = segments + 1;
    this.length = length;
    this.pos = Array.from({ length: this.n }, (_, i) => start.clone().add(new THREE.Vector3(0, (-length * i) / segments, 0)));
    this.prev = this.pos.map((p) => p.clone());
  }

  /**
   * @param tip rod tip (pinned)
   * @param end lure position if pinned, or null when free
   * @param targetLength desired rest length (clamped to never be shorter than the span)
   * @param collide optional per-point constraint (dock, water)
   */
  step(
    dt: number,
    tip: THREE.Vector3,
    end: THREE.Vector3 | null,
    targetLength: number,
    collide?: (p: THREE.Vector3, prev: THREE.Vector3) => void,
    iterations = 14,
  ) {
    const span = end ? tip.distanceTo(end) : 0;
    this.length = Math.max(targetLength, span * 1.002, 0.05);
    const segLen = this.length / (this.n - 1);
    const g = -9.8 * dt * dt;
    const last = this.n - 1;
    for (let i = 1; i < this.n; i++) {
      if (i === last && end) continue;
      const p = this.pos[i];
      const pr = this.prev[i];
      const damping = p.y < 0 ? 0.86 : 0.985;
      this.tmp.subVectors(p, pr).multiplyScalar(damping);
      pr.copy(p);
      p.add(this.tmp);
      p.y += g;
    }
    this.pos[0].copy(tip);
    this.prev[0].copy(tip);
    if (end) {
      this.pos[last].copy(end);
      this.prev[last].copy(end);
    }
    for (let k = 0; k < iterations; k++) {
      for (let i = 0; i < last; i++) {
        const a = this.pos[i];
        const b = this.pos[i + 1];
        this.tmp.subVectors(b, a);
        const d = this.tmp.length() || 1e-6;
        const diff = (d - segLen) / d;
        const aPinned = i === 0;
        const bPinned = i + 1 === last && !!end;
        if (aPinned && bPinned) continue;
        if (aPinned) b.addScaledVector(this.tmp, -diff);
        else if (bPinned) a.addScaledVector(this.tmp, diff);
        else {
          a.addScaledVector(this.tmp, diff * 0.5);
          b.addScaledVector(this.tmp, -diff * 0.5);
        }
      }
      if (collide) for (let i = 1; i < (end ? last : this.n); i++) collide(this.pos[i], this.prev[i]);
    }
    this.enforceInextensible(tip, end, segLen);
  }

  /**
   * FABRIK-style passes that only ever shorten segments: guarantees no segment is longer than its
   * rest length (the line can go slack, never stretch), whatever the endpoints just did.
   */
  private enforceInextensible(tip: THREE.Vector3, end: THREE.Vector3 | null, segLen: number) {
    const last = this.n - 1;
    const clampSeg = (from: THREE.Vector3, to: THREE.Vector3) => {
      this.tmp.subVectors(to, from);
      const d = this.tmp.length();
      if (d > segLen) to.copy(from).addScaledVector(this.tmp, segLen / d);
    };
    for (let pass = 0; pass < 40; pass++) {
      this.pos[0].copy(tip);
      for (let i = 0; i < last; i++) clampSeg(this.pos[i], this.pos[i + 1]);
      if (!end) break;
      this.pos[last].copy(end);
      for (let i = last; i > 0; i--) clampSeg(this.pos[i], this.pos[i - 1]);
      // After the end-anchored pass only the tip segment can still be long; stop once it fits.
      if (this.pos[1].distanceTo(tip) <= segLen * 1.005) break;
    }
    this.pos[0].copy(tip);
  }

  /** Teleport the whole rope (e.g. after a long pause), avoiding a whip. */
  reset(tip: THREE.Vector3) {
    for (let i = 0; i < this.n; i++) {
      this.pos[i].copy(tip).y -= (this.length * i) / (this.n - 1);
      this.prev[i].copy(this.pos[i]);
    }
  }

  maxSegmentStretch(): number {
    const segLen = this.length / (this.n - 1);
    let m = 0;
    for (let i = 0; i < this.n - 1; i++) m = Math.max(m, this.pos[i].distanceTo(this.pos[i + 1]) / segLen);
    return m;
  }
}
