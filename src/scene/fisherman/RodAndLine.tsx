/** Fishing rod (spring-driven bend), spinning reel, Verlet line and lure. */
import { Line } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { MAX_DT } from '../../state/clock';
import { phaseProgress, useStore } from '../../state/store';
import { lurePosition } from '../catchChoreo';
import { SU, U } from '../env/environment';
import { DOCK } from '../layout';
import { refs } from '../sceneRefs';
import { placeLimb } from './ik';
import { rodRig } from './Fisherman';
import { Rope } from './rope';

const SEGMENTS = 12;
const HANDLE = 0.32;
const BLANK = 1.85;
const ROPE_SEG = 24;

const segLen = (i: number) => (i < 2 ? HANDLE / 2 : BLANK / (SEGMENTS - 2));
const radiusAt = (i: number) => (i < 2 ? 0.017 : THREE.MathUtils.lerp(0.009, 0.0025, (i - 2) / (SEGMENTS - 3)));

const TENSION: Record<string, number> = {
  idle: 0.14,
  targeting: 0.14,
  casting: 0.1,
  hooked: 0.9,
  reeling: 0.95,
  landed: 0.55,
  panelOpen: 0.35,
  releasing: 0.3,
};

const collide = (p: THREE.Vector3, prev: THREE.Vector3) => {
  const onDock = Math.abs(p.x - DOCK.x) < DOCK.width / 2 + 0.05 && p.z > DOCK.zEnd - 0.05 && p.z < DOCK.zStart;
  if (onDock && p.y < DOCK.top + 0.012) {
    p.y = DOCK.top + 0.012;
    prev.y = p.y;
  }
  if (p.y < -2.5) p.y = -2.5;
};

export function RodAndLine() {
  const segs = useRef<(THREE.Mesh | null)[]>([]);
  const reel = useRef<THREE.Group>(null);
  const crank = useRef<THREE.Group>(null);
  const lure = useRef<THREE.Group>(null);
  const line = useRef<Line2>(null);

  const geos = useMemo(
    () => Array.from({ length: SEGMENTS }, (_, i) => new THREE.CylinderGeometry(radiusAt(i + 1), radiusAt(i), 1, i < 2 ? 10 : 6)),
    [],
  );
  const mats = useMemo(
    () => ({
      cork: new THREE.MeshStandardMaterial({ color: '#b48a5a', roughness: 0.9 }),
      blank: new THREE.MeshStandardMaterial({ color: '#1f2a33', roughness: 0.35, metalness: 0.3 }),
      reel: new THREE.MeshStandardMaterial({ color: '#2b2f33', roughness: 0.35, metalness: 0.7 }),
      spool: new THREE.MeshStandardMaterial({ color: '#c8ccd0', roughness: 0.25, metalness: 0.9 }),
      lure: new THREE.MeshStandardMaterial({ color: '#d8352a', roughness: 0.3, metalness: 0.2 }),
      lureBelly: new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.3, metalness: 0.4 }),
    }),
    [],
  );

  const sim = useMemo(() => {
    const rope = new Rope(ROPE_SEG, refs.rodTip, 0.6);
    return {
      rope,
      B: new THREE.Vector3(),
      Bv: new THREE.Vector3(),
      prevTip: refs.rodTip.clone(),
      tipVel: new THREE.Vector3(),
      lureDisplay: refs.rodTip.clone(),
      lureTarget: new THREE.Vector3(),
      pinned: false,
      length: 0.6,
      pts: Array.from({ length: SEGMENTS + 1 }, () => new THREE.Vector3()),
      flat: new Float32Array((ROPE_SEG + 1) * 3),
      crank: 0,
      tmp: new THREE.Vector3(),
      tmp2: new THREE.Vector3(),
      lineColor: new THREE.Color(),
    };
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    if (dt <= 0) return;
    const s = useStore.getState();
    const state = s.machine.state;
    const p = phaseProgress();
    const base = rodRig.base;
    const dir = rodRig.dir;
    const total = HANDLE + BLANK;

    // --- rod bend: spring toward line tension + lag from tip velocity ---
    const lurePos = sim.rope.pos[sim.rope.n - 1];
    const estTip = sim.tmp.copy(base).addScaledVector(dir, total);
    const toLure = sim.tmp2.subVectors(lurePos, estTip);
    toLure.addScaledVector(dir, -toLure.dot(dir));
    if (toLure.lengthSq() < 1e-6) toLure.set(0, -1, 0).addScaledVector(dir, -dir.y);
    toLure.normalize();
    let tension = TENSION[state] ?? 0.15;
    if (state === 'hooked' && p < 0.33) tension = 0.2;
    if (state === 'reeling') tension += Math.sin(SU.uTime.value * 9) * 0.12;
    const target = toLure.multiplyScalar(tension);
    const lag = sim.tipVel.clone().addScaledVector(dir, -sim.tipVel.dot(dir)).multiplyScalar(-0.07);
    target.add(lag.clampLength(0, 0.7));
    sim.Bv.addScaledVector(sim.tmp.subVectors(target, sim.B), 140 * dt).multiplyScalar(Math.max(0, 1 - 13 * dt));
    sim.B.addScaledVector(sim.Bv, dt).clampLength(0, 1.35);

    const bendAmt = sim.B.length();
    const bdir = bendAmt > 1e-5 ? sim.tmp2.copy(sim.B).divideScalar(bendAmt) : sim.tmp2.set(0, -1, 0);
    sim.pts[0].copy(base).addScaledVector(dir, -0.12);
    let acc = 0;
    for (let i = 0; i < SEGMENTS; i++) {
      acc += segLen(i);
      const th = bendAmt * Math.pow(acc / total, 2) * 1.25;
      const step = sim.tmp.copy(dir).multiplyScalar(Math.cos(th)).addScaledVector(bdir, Math.sin(th));
      sim.pts[i + 1].copy(sim.pts[i]).addScaledVector(step, segLen(i));
    }
    for (let i = 0; i < SEGMENTS; i++) {
      const m = segs.current[i];
      if (m) placeLimb(m, sim.pts[i], sim.pts[i + 1]);
    }
    const tip = sim.pts[SEGMENTS];
    sim.tipVel.subVectors(tip, sim.prevTip).divideScalar(dt);
    if (sim.tipVel.length() > 40) sim.tipVel.setLength(40);
    sim.prevTip.copy(tip);
    refs.rodTip.copy(tip);

    // --- reel ---
    if (reel.current) {
      const rp = sim.pts[1];
      reel.current.position.copy(rp);
      reel.current.position.y -= 0.05;
      reel.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      sim.crank += dt * (state === 'reeling' ? 14 : state === 'releasing' && p > 0.45 ? 8 : 0);
      if (crank.current) crank.current.rotation.x = sim.crank;
    }

    // --- line ---
    const want = lurePosition(state, p, refs.anchors, sim.lureTarget);
    let targetLen: number;
    if (want) {
      if (!sim.pinned) {
        sim.lureDisplay.copy(lurePos);
        sim.pinned = true;
      }
      sim.lureDisplay.lerp(want, 1 - Math.exp(-dt * 30));
      const span = tip.distanceTo(sim.lureDisplay);
      const slack = state === 'casting' ? 1.12 : state === 'hooked' ? 1.04 : state === 'reeling' ? 1.006 : 1.06;
      targetLen = span * slack;
      sim.length = targetLen;
    } else {
      sim.pinned = false;
      sim.length += (0.6 - sim.length) * Math.min(1, dt * 3);
      targetLen = sim.length;
    }
    sim.rope.step(dt, tip, want ? sim.lureDisplay : null, targetLen, collide);
    refs.lure.copy(sim.rope.pos[sim.rope.n - 1]);

    for (let i = 0; i < sim.rope.n; i++) {
      const q = sim.rope.pos[i];
      sim.flat[i * 3] = q.x;
      sim.flat[i * 3 + 1] = q.y;
      sim.flat[i * 3 + 2] = q.z;
    }
    if (line.current) {
      line.current.geometry.setPositions(sim.flat);
      const night = U.night.value as number;
      const m = line.current.material;
      sim.lineColor.set('#eef3f6').lerp(new THREE.Color('#bcd2ff'), night);
      m.color.copy(sim.lineColor);
      m.opacity = 0.75 - night * 0.15;
    }

    // --- lure ---
    if (lure.current) {
      const last = sim.rope.pos[sim.rope.n - 1];
      const prev = sim.rope.pos[sim.rope.n - 2];
      lure.current.position.copy(last);
      const d = sim.tmp.subVectors(last, prev);
      if (d.lengthSq() > 1e-8) lure.current.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
      const onFish =
        (state === 'hooked' && p >= 0.33) ||
        state === 'reeling' ||
        state === 'landed' ||
        state === 'panelOpen' ||
        (state === 'releasing' && p <= 0.45);
      lure.current.visible = !onFish;
    }
  });

  const initial = useMemo(() => Array.from({ length: ROPE_SEG + 1 }, (_, i) => new THREE.Vector3(0, -i * 0.02, 0)), []);

  return (
    <group name="rod">
      {geos.map((g, i) => (
        <mesh
          key={i}
          geometry={g}
          material={i < 2 ? mats.cork : mats.blank}
          ref={(m) => {
            segs.current[i] = m;
          }}
          castShadow
        />
      ))}
      <group ref={reel}>
        <mesh material={mats.reel} position={[0, 0, -0.03]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.022, 0.026, 0.05, 14]} />
        </mesh>
        <mesh material={mats.spool} position={[0, 0.035, -0.03]}>
          <cylinderGeometry args={[0.02, 0.02, 0.025, 14]} />
        </mesh>
        <mesh material={mats.reel} position={[0, -0.01, -0.012]}>
          <boxGeometry args={[0.008, 0.04, 0.02]} />
        </mesh>
        <group ref={crank} position={[-0.03, 0, -0.03]}>
          <mesh material={mats.reel} position={[0, 0, 0.025]}>
            <boxGeometry args={[0.006, 0.006, 0.05]} />
          </mesh>
          <mesh material={mats.spool} position={[-0.01, 0, 0.05]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.006, 0.006, 0.02, 8]} />
          </mesh>
        </group>
      </group>
      <Line ref={line} points={initial} color="#eef3f6" lineWidth={1.25} transparent opacity={0.75} />
      <group ref={lure}>
        <mesh material={mats.lure} position={[0, -0.03, 0]} scale={[0.7, 1, 0.5]}>
          <capsuleGeometry args={[0.013, 0.035, 4, 8]} />
        </mesh>
        <mesh material={mats.lureBelly} position={[0, -0.035, 0.006]} scale={[0.6, 0.8, 0.3]}>
          <capsuleGeometry args={[0.012, 0.03, 4, 8]} />
        </mesh>
        <mesh material={mats.spool} position={[0, -0.075, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.009, 0.0016, 4, 10, Math.PI * 1.4]} />
        </mesh>
      </group>
    </group>
  );
}

