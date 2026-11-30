/** Canadian Shield shoreline: far forested shore, a granite point with a canoe, an island, and a cottage. */
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { U } from './env/environment';
import { canoeGeometry, graniteGeometry, rng, spruceGeometry, whitePineGeometry } from './geo';
import { lakeDepth, lakebedColor } from './layout';
import { patchMaterial } from './shaders/patchMaterial';

type HeightFn = (x: number, z: number) => number;

const n2 = (x: number, z: number) =>
  Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * 0.5 +
  Math.sin(x * 0.037 - z * 0.05) * 0.8 +
  Math.sin(x * 0.29 + z * 0.23) * 0.18;

export const farShoreHeight: HeightFn = (x, z) => {
  const shoreZ = -112 + Math.sin(x * 0.045) * 6 + Math.sin(x * 0.13) * 2;
  const t = THREE.MathUtils.smoothstep(-(z - shoreZ), -14, 18);
  const hills = 3.5 + n2(x, z) * 3 + Math.max(0, Math.sin(x * 0.02 + 1)) * 5;
  return THREE.MathUtils.lerp(-lakeDepth(x, z) - 1, hills, t);
};

export const pointHeight: HeightFn = (x, z) => {
  // An elongated granite point reaching in from the left, tip near (-18, -25)
  const cx = -50;
  const cz = -27;
  const a = 0.28;
  const dx = x - cx;
  const dz = z - cz;
  const rx = (dx * Math.cos(a) - dz * Math.sin(a)) / 33;
  const rz = (dx * Math.sin(a) + dz * Math.cos(a)) / 13;
  const r2 = rx * rx + rz * rz;
  return (1 - r2) * 6.5 - 0.9 + n2(x * 1.5, z * 1.5) * 0.6;
};

export const islandHeight: HeightFn = (x, z) => {
  const dx = (x - 36) / 9;
  const dz = (z + 64) / 5.5;
  return (1 - dx * dx - dz * dz) * 3.4 - 0.6 + n2(x * 2, z * 2) * 0.3;
};

function landGeometry(fn: HeightFn, x0: number, x1: number, z0: number, z1: number, sx: number, sz: number) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, sx, sz);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const granite = new THREE.Color('#a28d88');
  const graniteDark = new THREE.Color('#6f6460');
  const moss = new THREE.Color('#4d5a35');
  const forest = new THREE.Color('#26331f');
  const tmpC = new THREE.Color();
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // Below the waterline the land tucks just under the lakebed, so it never shows a hard edge.
    const raw = fn(x, z);
    const h = Math.max(raw, -lakeDepth(x, z) - 2.5);
    pos.setY(i, h);
    const nn = n2(x * 3, z * 3);
    c.copy(granite).lerp(graniteDark, THREE.MathUtils.clamp(nn, 0, 1) * 0.6);
    const veg = THREE.MathUtils.smoothstep(h, 0.9, 2.6);
    c.lerp(moss, veg * 0.7).lerp(forest, THREE.MathUtils.smoothstep(h, 2.2, 6) * 0.85);
    // Underwater: fade into the exact lakebed colour so there's no visible seam.
    if (h < 0.2) c.lerp(lakebedColor(x, z, Math.max(-h, 0), tmpC), THREE.MathUtils.smoothstep(-h, -0.2, 0.9));
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

interface TreeSpot {
  x: number;
  y: number;
  z: number;
  s: number;
  rot: number;
}

function scatterTrees(fn: HeightFn, x0: number, x1: number, z0: number, z1: number, count: number, seed: number, minH = 1.1) {
  const r = rng(seed);
  const out: TreeSpot[] = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 30) {
    const x = x0 + r() * (x1 - x0);
    const z = z0 + r() * (z1 - z0);
    const y = fn(x, z);
    if (y < minH) continue;
    out.push({ x, y: y - 0.2, z, s: 0.75 + r() * 0.6, rot: r() * Math.PI * 2 });
  }
  return out;
}

function Trees({ spots, kind, height, seed }: { spots: TreeSpot[]; kind: 'spruce' | 'pine'; height: number; seed: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => (kind === 'spruce' ? spruceGeometry(seed) : whitePineGeometry(seed)), [kind, seed]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), []);
  useLayoutEffect(() => {
    const m = ref.current!;
    const o = new THREE.Object3D();
    spots.forEach((s, i) => {
      o.position.set(s.x, s.y, s.z);
      o.rotation.set(0, kind === 'pine' ? 0.2 * Math.sin(s.rot) : s.rot, 0);
      const h = height * s.s;
      o.scale.set(h * (kind === 'pine' ? 1 : 0.9), h, h);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [spots, height, kind]);
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} castShadow />;
}

function Rocks({ fn, x0, x1, z0, z1, count, seed, scale = 1 }: { fn: HeightFn; x0: number; x1: number; z0: number; z1: number; count: number; seed: number; scale?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => graniteGeometry(seed, 2, 0.5), [seed]);
  const mat = useMemo(
    () => patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), { caustics: true }),
    [],
  );
  const spots = useMemo(() => {
    const r = rng(seed);
    const out: { x: number; y: number; z: number; s: number; rot: number }[] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const x = x0 + r() * (x1 - x0);
      const z = z0 + r() * (z1 - z0);
      const y = fn(x, z);
      if (y < -0.6 || y > 1.4) continue; // only along the waterline
      out.push({ x, y, z, s: (0.6 + r() * 1.6) * scale, rot: r() * 6.28 });
    }
    return out;
  }, [fn, x0, x1, z0, z1, count, seed, scale]);
  useLayoutEffect(() => {
    const m = ref.current!;
    const o = new THREE.Object3D();
    spots.forEach((s, i) => {
      o.position.set(s.x, s.y - s.s * 0.15, s.z);
      o.rotation.set(0, s.rot, 0);
      o.scale.set(s.s * 1.3, s.s, s.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [spots]);
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} castShadow receiveShadow />;
}

function Cottage() {
  const y = farShoreHeight(16, -118) + 0.1;
  const winMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2a2a2a', emissive: '#ffb35c', emissiveIntensity: 0 }), []);
  useFrame(() => {
    winMat.emissiveIntensity = 0.15 + (U.night.value as number) * 3.2;
  });
  return (
    <group position={[16, y, -118]} rotation-y={0.25}>
      <mesh position={[0, 1.4, 0]} castShadow>
        <boxGeometry args={[6, 2.8, 4.2]} />
        <meshStandardMaterial color="#7b4a32" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.6, 0]} rotation-y={Math.PI / 4} scale={[1, 0.55, 1]}>
        <coneGeometry args={[4.6, 3, 4]} />
        <meshStandardMaterial color="#3d3f43" roughness={0.8} />
      </mesh>
      <mesh position={[1.8, 4.2, 0.6]}>
        <boxGeometry args={[0.6, 1.6, 0.6]} />
        <meshStandardMaterial color="#7d736c" />
      </mesh>
      {[-1.6, 0.4, 1.9].map((x) => (
        <mesh key={x} position={[x, 1.5, 2.12]} material={winMat}>
          <boxGeometry args={[0.9, 0.8, 0.05]} />
        </mesh>
      ))}
      {/* small dock */}
      <mesh position={[-1, 0.0, 6]}>
        <boxGeometry args={[1.4, 0.15, 6]} />
        <meshStandardMaterial color="#6d5a45" />
      </mesh>
    </group>
  );
}

function Canoe() {
  const geo = useMemo(() => canoeGeometry(), []);
  const y = Math.max(pointHeight(-19.5, -23.5), 0) + 0.08;
  return (
    <group position={[-19.5, y, -23.5]} rotation={[0.04, 0.9, -0.12]} scale={5}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#b23a2a" roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      {/* gunwales + thwart */}
      <mesh position={[0, 0.055, 0]}>
        <boxGeometry args={[0.6, 0.006, 0.012]} />
        <meshStandardMaterial color="#c79a62" />
      </mesh>
      <mesh position={[0.02, 0.058, -0.084]}>
        <boxGeometry args={[0.86, 0.008, 0.01]} />
        <meshStandardMaterial color="#c79a62" />
      </mesh>
      <mesh position={[0.02, 0.058, 0.084]}>
        <boxGeometry args={[0.86, 0.008, 0.01]} />
        <meshStandardMaterial color="#c79a62" />
      </mesh>
      <mesh position={[0.18, 0.03, 0.03]} rotation={[0.2, 0.3, 1.2]}>
        <boxGeometry args={[0.32, 0.004, 0.025]} />
        <meshStandardMaterial color="#d2aa6c" />
      </mesh>
    </group>
  );
}

export function Shoreline({ treeScale = 1 }: { treeScale?: number }) {
  const farGeo = useMemo(() => landGeometry(farShoreHeight, -340, 340, -165, -100, 170, 32), []);
  const pointGeo = useMemo(() => landGeometry(pointHeight, -95, -12, -48, -4, 90, 50), []);
  const islandGeo = useMemo(() => landGeometry(islandHeight, 25, 47, -71, -57, 30, 20), []);
  const landMat = useMemo(
    () => patchMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), { caustics: true }),
    [],
  );
  const trees = useMemo(() => {
    const n = (k: number) => Math.round(k * treeScale);
    return {
      farSpruce: scatterTrees(farShoreHeight, -320, 320, -165, -108, n(520), 1, 0.9),
      farPine: scatterTrees(farShoreHeight, -280, 280, -155, -110, n(110), 2, 1.5),
      pointSpruce: scatterTrees(pointHeight, -90, -14, -46, -6, n(90), 3, 1.6),
      pointPine: scatterTrees(pointHeight, -90, -18, -46, -6, n(26), 4, 2.4),
      islandPine: scatterTrees(islandHeight, 28, 44, -69, -59, n(6), 5, 1.4),
      islandSpruce: scatterTrees(islandHeight, 28, 44, -69, -59, n(10), 6, 1.2),
    };
  }, [treeScale]);

  return (
    <group name="shoreline">
      <mesh geometry={farGeo} material={landMat} receiveShadow />
      <mesh geometry={pointGeo} material={landMat} receiveShadow castShadow />
      <mesh geometry={islandGeo} material={landMat} receiveShadow />
      <Trees spots={trees.farSpruce} kind="spruce" height={10} seed={11} />
      <Trees spots={trees.farPine} kind="pine" height={14} seed={12} />
      <Trees spots={trees.pointSpruce} kind="spruce" height={10} seed={13} />
      <Trees spots={trees.pointPine} kind="pine" height={15} seed={14} />
      <Trees spots={trees.islandPine} kind="pine" height={13} seed={15} />
      <Trees spots={trees.islandSpruce} kind="spruce" height={8} seed={16} />
      <Rocks fn={pointHeight} x0={-60} x1={-12} z0={-46} z1={-4} count={40} seed={21} scale={1.1} />
      <Rocks fn={islandHeight} x0={25} x1={47} z0={-71} z1={-57} count={10} seed={22} />
      <Rocks fn={farShoreHeight} x0={-200} x1={200} z0={-124} z1={-104} count={90} seed={23} scale={1.8} />
      <Cottage />
      <Canoe />
    </group>
  );
}
