/** Lily pads and cattails near the dock. */
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { rng } from './geo';
import { DOCK, LILY_CLUSTERS } from './layout';
import { patchMaterial } from './shaders/patchMaterial';

function LilyPads() {
  const pads = useRef<THREE.InstancedMesh>(null);
  const flowers = useRef<THREE.InstancedMesh>(null);
  const total = LILY_CLUSTERS.reduce((a, c) => a + c.n, 0);
  const flowerCount = 9;
  const { padGeo, padMat, flowerGeo, flowerMat } = useMemo(() => {
    const padGeo = new THREE.CircleGeometry(1, 20, 0.35, Math.PI * 2 - 0.35);
    padGeo.rotateX(-Math.PI / 2);
    const padMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55, side: THREE.DoubleSide });
    const flowerGeo = new THREE.ConeGeometry(0.11, 0.09, 8, 1, true);
    flowerGeo.rotateX(Math.PI);
    flowerGeo.translate(0, 0.05, 0);
    const flowerMat = new THREE.MeshStandardMaterial({ color: '#fbf6ee', emissive: '#fff3d8', emissiveIntensity: 0.05, side: THREE.DoubleSide });
    return { padGeo, padMat, flowerGeo, flowerMat };
  }, []);
  useLayoutEffect(() => {
    const r = rng(9);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const g1 = new THREE.Color('#3f6b2f');
    const g2 = new THREE.Color('#5c7f33');
    const g3 = new THREE.Color('#7a6a32');
    let i = 0;
    let f = 0;
    for (const cl of LILY_CLUSTERS) {
      for (let k = 0; k < cl.n; k++) {
        const a = r() * Math.PI * 2;
        const d = Math.sqrt(r()) * cl.r;
        const x = cl.x + Math.cos(a) * d;
        const z = cl.z + Math.sin(a) * d;
        if (Math.abs(x - DOCK.x) < DOCK.width / 2 + 0.3 && z > DOCK.zEnd - 0.3) continue;
        const s = 0.16 + r() * 0.16;
        o.position.set(x, 0.012 + r() * 0.004, z);
        o.rotation.set((r() - 0.5) * 0.05, r() * Math.PI * 2, (r() - 0.5) * 0.05);
        o.scale.setScalar(s);
        o.updateMatrix();
        pads.current!.setMatrixAt(i, o.matrix);
        c.copy(g1).lerp(g2, r()).lerp(g3, r() * r() * 0.6);
        pads.current!.setColorAt(i, c);
        i++;
        if (f < flowerCount && r() < 0.18) {
          o.position.y = 0.02;
          o.position.x += 0.05;
          o.scale.setScalar(0.9 + r() * 0.4);
          o.updateMatrix();
          flowers.current!.setMatrixAt(f++, o.matrix);
        }
      }
    }
    pads.current!.count = i;
    flowers.current!.count = f;
    pads.current!.instanceMatrix.needsUpdate = true;
    if (pads.current!.instanceColor) pads.current!.instanceColor.needsUpdate = true;
    flowers.current!.instanceMatrix.needsUpdate = true;
    pads.current!.computeBoundingSphere();
    flowers.current!.computeBoundingSphere();
  }, []);
  return (
    <group>
      <instancedMesh ref={pads} args={[padGeo, padMat, total]} receiveShadow />
      <instancedMesh ref={flowers} args={[flowerGeo, flowerMat, flowerCount]} />
    </group>
  );
}

function Cattails({ count }: { count: number }) {
  const stems = useRef<THREE.InstancedMesh>(null);
  const heads = useRef<THREE.InstancedMesh>(null);
  const leaves = useRef<THREE.InstancedMesh>(null);
  const { stemGeo, headGeo, leafGeo, stemMat, headMat, leafMat } = useMemo(() => {
    const stemGeo = new THREE.CylinderGeometry(0.008, 0.012, 1, 4);
    stemGeo.translate(0, 0.5, 0);
    const headGeo = new THREE.CapsuleGeometry(0.028, 0.16, 3, 6);
    const leafGeo = new THREE.PlaneGeometry(0.035, 1, 1, 5);
    leafGeo.translate(0, 0.5, 0);
    const lp = leafGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < lp.count; i++) {
      const y = lp.getY(i);
      lp.setX(i, lp.getX(i) * (1 - y * 0.8));
      lp.setZ(i, y * y * 0.25); // arch outward
    }
    leafGeo.computeVertexNormals();
    const stemMat = patchMaterial(new THREE.MeshStandardMaterial({ color: '#56703a', roughness: 0.8 }), { sway: 0.05 });
    const leafMat = patchMaterial(
      new THREE.MeshStandardMaterial({ color: '#5f7d3c', roughness: 0.75, side: THREE.DoubleSide }),
      { sway: 0.07 },
    );
    const headMat = new THREE.MeshStandardMaterial({ color: '#5b3a22', roughness: 0.95 });
    return { stemGeo, headGeo, leafGeo, stemMat, headMat, leafMat };
  }, []);
  useLayoutEffect(() => {
    const r = rng(17);
    const o = new THREE.Object3D();
    const spots: [number, number][] = [];
    // A stand on each side of the dock's shore end and in the left shallows
    const stands = [
      { x: -6.6, z: 4.5, rx: 1.8, rz: 3.2, n: 0.45 },
      { x: -0.9, z: 7.5, rx: 1.4, rz: 2.2, n: 0.25 },
      { x: -10.5, z: -4.5, rx: 1.6, rz: 2.4, n: 0.3 },
    ];
    for (const s of stands) {
      const n = Math.round(count * s.n);
      for (let k = 0; k < n; k++) spots.push([s.x + (r() - 0.5) * 2 * s.rx, s.z + (r() - 0.5) * 2 * s.rz]);
    }
    let li = 0;
    spots.forEach(([x, z], i) => {
      const h = 1.1 + r() * 0.8;
      const lean = (r() - 0.5) * 0.12;
      o.position.set(x, -0.4, z);
      o.rotation.set(lean, r() * 6.28, lean * 0.5);
      o.scale.set(1, h, 1);
      o.updateMatrix();
      stems.current!.setMatrixAt(i, o.matrix);
      // head sits ~80% up the stem (computed in stem-local space)
      const headPos = new THREE.Vector3(0, 0.84, 0).applyMatrix4(o.matrix);
      const ho = new THREE.Object3D();
      ho.position.copy(headPos);
      ho.rotation.copy(o.rotation);
      ho.updateMatrix();
      heads.current!.setMatrixAt(i, ho.matrix);
      for (let j = 0; j < 2 && li < count * 2; j++) {
        o.position.set(x + (r() - 0.5) * 0.15, -0.4, z + (r() - 0.5) * 0.15);
        o.rotation.set(0, r() * 6.28, 0);
        o.scale.set(1, h * (0.7 + r() * 0.3), 1);
        o.updateMatrix();
        leaves.current!.setMatrixAt(li++, o.matrix);
      }
    });
    stems.current!.count = spots.length;
    heads.current!.count = spots.length;
    leaves.current!.count = li;
    for (const m of [stems, heads, leaves]) {
      m.current!.instanceMatrix.needsUpdate = true;
      m.current!.computeBoundingSphere();
    }
  }, [count]);
  return (
    <group>
      <instancedMesh ref={stems} args={[stemGeo, stemMat, count]} castShadow />
      <instancedMesh ref={heads} args={[headGeo, headMat, count]} castShadow />
      <instancedMesh ref={leaves} args={[leafGeo, leafMat, count * 2]} />
    </group>
  );
}

export function Vegetation({ cattails = 80 }: { cattails?: number }) {
  return (
    <group name="vegetation">
      <LilyPads />
      <Cattails count={cattails} />
    </group>
  );
}
