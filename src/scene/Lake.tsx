/** Lakebed (sand, silt, rocks, sunken logs, weeds) with caustics and depth absorption. */
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { graniteGeometry, rng } from './geo';
import { BOULDERS, LOGS, lakeDepth, lakebedColor } from './layout';
import { patchMaterial } from './shaders/patchMaterial';

function useLakebed() {
  return useMemo(() => {
    const g = new THREE.PlaneGeometry(200, 150, 150, 120);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -45);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = lakeDepth(x, z);
      pos.setY(i, -d);
      lakebedColor(x, z, d, c);
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const m = patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), {
      caustics: true,
    });
    return { g, m };
  }, []);
}

function Boulders() {
  const items = useMemo(
    () =>
      BOULDERS.map((b, i) => ({
        ...b,
        geo: graniteGeometry(100 + i, 2, 0.6),
        y: -lakeDepth(b.x, b.z) + b.s * 0.15,
      })),
    [],
  );
  const mat = useMemo(
    () => patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), { caustics: true }),
    [],
  );
  return (
    <group>
      {items.map((b, i) => (
        <mesh key={i} geometry={b.geo} material={mat} position={[b.x, b.y, b.z]} scale={b.s} rotation-y={i * 1.3} />
      ))}
    </group>
  );
}

function Logs() {
  const mat = useMemo(
    () =>
      patchMaterial(new THREE.MeshStandardMaterial({ color: '#4a3b2a', roughness: 0.95 }), {
        caustics: true,
      }),
    [],
  );
  return (
    <group>
      {LOGS.map((l, i) => (
        <group key={i} position={[l.x, -lakeDepth(l.x, l.z) + l.r * 0.8, l.z]} rotation-y={l.rotY}>
          <mesh material={mat} rotation-z={Math.PI / 2} rotation-x={0.05}>
            <cylinderGeometry args={[l.r * 0.85, l.r, l.len, 9, 1]} />
          </mesh>
          <mesh material={mat} position={[l.len * 0.18, l.r * 0.6, 0.1]} rotation-z={0.9}>
            <cylinderGeometry args={[0.04, 0.07, 1.1, 5]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Weeds({ count }: { count: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(0.09, 1, 1, 6);
    geo.translate(0, 0.5, 0);
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 - p.getY(i) * 0.7));
    const mat = patchMaterial(
      new THREE.MeshStandardMaterial({ color: '#4f7a3a', roughness: 0.8, side: THREE.DoubleSide }),
      { sway: 0.12 },
    );
    return { geo, mat };
  }, []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const r = rng(42);
    const o = new THREE.Object3D();
    let placed = 0;
    while (placed < count) {
      // Patches of weeds, clustered near logs and the left shallows
      const cx = (r() - 0.5) * 34;
      const cz = -r() * 28 + 4;
      const d = lakeDepth(cx, cz);
      if (d > 4.2 || (Math.abs(cx + 3.4) < 1.6 && cz > -1.5)) continue;
      const n = 3 + Math.floor(r() * 5);
      for (let k = 0; k < n && placed < count; k++) {
        const x = cx + (r() - 0.5) * 1.4;
        const z = cz + (r() - 0.5) * 1.4;
        const dd = lakeDepth(x, z);
        o.position.set(x, -dd, z);
        o.rotation.set(0, r() * Math.PI, 0);
        const h = Math.min(dd * (0.35 + r() * 0.5), 2.2);
        o.scale.set(0.8 + r() * 0.8, h, 1);
        o.updateMatrix();
        m.setMatrixAt(placed++, o.matrix);
      }
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count]);
  return <instancedMesh ref={ref} args={[geo, mat, count]} frustumCulled={false} />;
}

export function Lake({ weeds = 220 }: { weeds?: number }) {
  const { g, m } = useLakebed();
  return (
    <group name="lake">
      <mesh geometry={g} material={m} receiveShadow />
      <Boulders />
      <Logs />
      <Weeds count={weeds} />
    </group>
  );
}
