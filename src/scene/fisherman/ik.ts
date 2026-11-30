import * as THREE from 'three';

const dir = new THREE.Vector3();
const n = new THREE.Vector3();

/**
 * Analytic two-bone IK. Returns the middle joint (elbow/knee) position for a chain
 * root → mid → end with segment lengths a and b, bending toward `pole`.
 * The end target is clamped to reachable distance (written back into `target`).
 */
export function solveTwoBone(root: THREE.Vector3, target: THREE.Vector3, a: number, b: number, pole: THREE.Vector3, outMid: THREE.Vector3) {
  dir.subVectors(target, root);
  let d = dir.length();
  const maxD = a + b - 1e-3;
  const minD = Math.abs(a - b) + 1e-3;
  if (d < 1e-6) dir.set(0, -1, 0);
  else dir.divideScalar(d);
  d = THREE.MathUtils.clamp(d, minD, maxD);
  target.copy(root).addScaledVector(dir, d);
  const cosA = THREE.MathUtils.clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const alpha = Math.acos(cosA);
  n.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (n.lengthSq() < 1e-8) n.set(0, 0, -1).addScaledVector(dir, -dir.z);
  n.normalize();
  outMid.copy(root).addScaledVector(dir, a * Math.cos(alpha)).addScaledVector(n, a * Math.sin(alpha));
  return outMid;
}

const UP = new THREE.Vector3(0, 1, 0);
const seg = new THREE.Vector3();

/** Place a unit-height Y-aligned cylinder mesh between two points. */
export function placeLimb(mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3) {
  seg.subVectors(to, from);
  const len = seg.length();
  mesh.position.copy(from).addScaledVector(seg, 0.5);
  if (len > 1e-6) mesh.quaternion.setFromUnitVectors(UP, seg.divideScalar(len));
  mesh.scale.set(1, len, 1);
}
