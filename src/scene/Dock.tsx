/** Weathered wooden dock with pilings, tackle box, bucket and a lantern (real point light at night). */
import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SU, U } from './env/environment';
import { rng } from './geo';
import { DOCK, lakeDepth } from './layout';
import { patchMaterial } from './shaders/patchMaterial';

const LANTERN = new THREE.Vector3(DOCK.x - 0.72, DOCK.top, 0.45);

function Planks() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const plankW = 0.17;
  const gap = 0.018;
  const count = Math.floor((DOCK.zStart - DOCK.zEnd) / (plankW + gap));
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.92, color: '#ffffff' }), []);
  useLayoutEffect(() => {
    const m = ref.current!;
    const r = rng(7);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const a = new THREE.Color('#8d7b66');
    const b = new THREE.Color('#6f6253');
    const grey = new THREE.Color('#9a958c');
    for (let i = 0; i < count; i++) {
      const z = DOCK.zEnd + plankW / 2 + i * (plankW + gap);
      o.position.set(DOCK.x + (r() - 0.5) * 0.04, DOCK.top - 0.03 + (r() - 0.5) * 0.008, z);
      o.rotation.set((r() - 0.5) * 0.012, (r() - 0.5) * 0.01, (r() - 0.5) * 0.012);
      o.scale.set(DOCK.width + (r() - 0.5) * 0.06, 1, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      c.copy(a).lerp(b, r()).lerp(grey, r() * 0.5);
      m.setColorAt(i, c);
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [count]);
  return (
    <instancedMesh ref={ref} args={[undefined, mat, count]} castShadow receiveShadow>
      <boxGeometry args={[1, 0.055, plankW]} />
    </instancedMesh>
  );
}

function Frame() {
  const wood = useMemo(
    () => patchMaterial(new THREE.MeshStandardMaterial({ color: '#4d4033', roughness: 0.95 }), { caustics: true }),
    [],
  );
  const pilings = useMemo(() => {
    const out: { x: number; z: number; h: number }[] = [];
    for (let z = DOCK.zEnd + 0.15; z < DOCK.zStart; z += 2.4) {
      for (const side of [-1, 1]) {
        const x = DOCK.x + side * (DOCK.width / 2 - 0.08);
        const h = DOCK.top + lakeDepth(x, z) + 0.15;
        out.push({ x, z, h });
      }
    }
    return out;
  }, []);
  const len = DOCK.zStart - DOCK.zEnd;
  return (
    <group>
      {pilings.map((p, i) => (
        <mesh key={i} material={wood} position={[p.x, DOCK.top + 0.12 - p.h / 2, p.z]} castShadow>
          <cylinderGeometry args={[0.1, 0.12, p.h, 8]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} material={wood} position={[DOCK.x + s * (DOCK.width / 2 - 0.05), DOCK.top - 0.15, DOCK.zEnd + len / 2]}>
          <boxGeometry args={[0.08, 0.2, len]} />
        </mesh>
      ))}
    </group>
  );
}

function TackleBox() {
  return (
    <group position={[DOCK.x + 0.68, DOCK.top, 0.55]} rotation-y={-0.35}>
      <mesh position={[0, 0.13, 0]} castShadow>
        <boxGeometry args={[0.46, 0.24, 0.26]} />
        <meshStandardMaterial color="#2f5d45" roughness={0.45} metalness={0.1} />
      </mesh>
      <mesh position={[0, 0.265, 0]} castShadow>
        <boxGeometry args={[0.47, 0.04, 0.27]} />
        <meshStandardMaterial color="#25493a" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.32, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.08, 0.012, 6, 16, Math.PI]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      <mesh position={[0.235, 0.16, 0]}>
        <boxGeometry args={[0.012, 0.04, 0.06]} />
        <meshStandardMaterial color="#c9c3b5" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

function Bucket() {
  return (
    <group position={[DOCK.x - 0.55, DOCK.top, 1.25]}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.13, 0.36, 18, 1, true]} />
        <meshStandardMaterial color="#8d969a" metalness={0.7} roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.01, 18]} />
        <meshStandardMaterial color="#6f777a" metalness={0.7} roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation-z={0.3}>
        <torusGeometry args={[0.16, 0.006, 4, 20, Math.PI]} />
        <meshStandardMaterial color="#555" metalness={0.8} />
      </mesh>
    </group>
  );
}

function Lantern() {
  const light = useRef<THREE.PointLight>(null);
  const glass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#fff2d6',
        emissive: '#ffb25a',
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.85,
        roughness: 0.15,
      }),
    [],
  );
  useLayoutEffect(() => {
    SU.uLanternPos.value.set(LANTERN.x, LANTERN.y + 0.25, LANTERN.z);
  }, []);
  useFrame(({ clock }) => {
    const l = U.lantern.value as number;
    const flicker = 1 + Math.sin(clock.elapsedTime * 13.0) * 0.03 + Math.sin(clock.elapsedTime * 7.3) * 0.04;
    if (light.current) {
      light.current.intensity = l * 5.5 * flicker;
      light.current.visible = l > 0.01;
    }
    glass.emissiveIntensity = 0.1 + l * 4.5 * flicker;
  });
  return (
    <group position={LANTERN}>
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.09, 0.06, 12]} />
        <meshStandardMaterial color="#2b2b2b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.17, 0]} material={glass}>
        <cylinderGeometry args={[0.065, 0.065, 0.2, 12]} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <coneGeometry args={[0.085, 0.07, 12]} />
        <meshStandardMaterial color="#2b2b2b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.37, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.04, 0.006, 4, 12]} />
        <meshStandardMaterial color="#2b2b2b" />
      </mesh>
      <pointLight ref={light} position={[0, 0.2, 0]} color="#ffb565" distance={14} decay={2} intensity={0} />
    </group>
  );
}

export function Dock() {
  return (
    <group name="dock">
      <Planks />
      <Frame />
      <TackleBox />
      <Bucket />
      <Lantern />
    </group>
  );
}
