/**
 * All fish in the lake: five clickable section fish + instanced ambient fish.
 * One frame loop steps steering, applies the catch choreography to the hooked fish,
 * and writes transforms / swim uniforms / discoverability cues.
 */
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { SECTIONS, sectionFishId, type AmbientSpecies, type SectionMeta } from '../../content/sections';
import { MAX_DT } from '../../state/clock';
import type { FishingState } from '../../state/fishingMachine';
import { startCatch } from '../../state/sequence';
import { phaseProgress, useStore } from '../../state/store';
import { SU, U } from '../env/environment';
import { fishPose, makeAnchors, type Anchors, type FishPose } from '../catchChoreo';
import { AMBIENT_NEAR_ZONE, AMBIENT_ZONE, CLICK_ZONE, LILY_CLUSTERS, LOGS, OBSTACLES, lakeDepth } from '../layout';
import { refs, splash } from '../sceneRefs';
import { makeFishUniforms, patchMaterial, type PatchedUniforms } from '../shaders/patchMaterial';
import { buildFishGeometry } from './fishGeometry';
import { fishTexture } from './fishTexture';
import { SPECIES, type SpeciesConfig } from './species';
import { createAgent, orient, stepAgent, type Agent } from './steering';

interface Runtime {
  agent: Agent;
  cfg: SpeciesConfig;
  phase: number;
  amp: number;
  bend: number;
  hover: number;
  jump: { t: number; from: THREE.Vector3; dir: THREE.Vector3 } | null;
}

/** Ambient fish per species: [species, near the dock, farther out]. Every one of them can be caught. */
const AMBIENT_MIX: Record<'desktop' | 'mobile', [AmbientSpecies, number, number][]> = {
  desktop: [
    ['commonCarp', 3, 1],
    ['smallmouthBass', 3, 1],
    ['longnoseGar', 2, 1],
    ['yellowPerch', 5, 1],
    ['bluegill', 5, 1],
    ['muskellunge', 1, 1],
    ['lakeTrout', 1, 2],
    ['kingSalmon', 1, 2],
  ],
  mobile: [
    ['commonCarp', 2, 0],
    ['smallmouthBass', 1, 1],
    ['longnoseGar', 1, 0],
    ['yellowPerch', 3, 0],
    ['bluegill', 3, 0],
    ['muskellunge', 1, 0],
    ['lakeTrout', 1, 0],
    ['kingSalmon', 0, 1],
  ],
};

/**
 * Hover / click area for ambient fish, in metres: the same height and width for every species,
 * and never shorter than the floor, so small fish are as easy to catch as big ones.
 */
export function ambientHitScale(length: number, coarse: boolean, out: THREE.Vector3) {
  const k = coarse ? 1.3 : 1;
  return out.set(Math.max(length * 0.6, 0.62) * k, 0.46 * k, 0.5 * k);
}

const COVER = [
  ...LOGS.map((l) => new THREE.Vector3(l.x, 0, l.z)),
  ...LILY_CLUSTERS.map((c) => new THREE.Vector3(c.x, 0, c.z)),
].filter((v) => v.z < CLICK_ZONE.max.z + 2 && v.z > CLICK_ZONE.min.z - 2);

const CATCH_STATES: ReadonlySet<FishingState> = new Set([
  'targeting',
  'casting',
  'hooked',
  'reeling',
  'landed',
  'panelOpen',
  'releasing',
]);

function makeMaterials(cfg: SpeciesConfig, section: boolean, u?: PatchedUniforms) {
  const body = patchMaterial(
    new THREE.MeshStandardMaterial({ map: fishTexture(cfg), roughness: 0.42, metalness: 0.05, side: THREE.DoubleSide }),
    { swim: true, rim: section },
    u,
  );
  const eye = patchMaterial(
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.2 }),
    { swim: true, eyeGlow: section },
    u,
  );
  return [body, eye];
}

const tmpPose: FishPose = { pos: new THREE.Vector3(), yaw: 0, pitch: 0, roll: 0, amp: 0, freq: 0, bend: 0 };
const euler = new THREE.Euler(0, 0, 0, 'YZX');
const quat = new THREE.Quaternion();
const mtx = new THREE.Matrix4();
const scl = new THREE.Vector3();
const v = new THREE.Vector3();

function mouthOf(r: Runtime, out: THREE.Vector3) {
  euler.set(r.agent.roll, r.agent.yaw, r.agent.pitch);
  return out.set(0.5 * r.cfg.length, 0, 0).applyEuler(euler).add(r.agent.pos);
}

function initialPos(zone: typeof CLICK_ZONE, i: number, n: number, seed: number) {
  const t = (i + 0.5) / n;
  return new THREE.Vector3(
    THREE.MathUtils.lerp(zone.min.x + 1.5, zone.max.x - 1.5, t),
    THREE.MathUtils.lerp(zone.min.y + 0.3, zone.max.y - 0.2, 0.3 + 0.4 * Math.sin(seed * 10) ** 2),
    THREE.MathUtils.lerp(zone.min.z + 1.5, zone.max.z - 1.5, (Math.sin(seed * 31.7) + 1) / 2),
  );
}

function SectionFish({ meta, runtime, uniforms, coarse }: { meta: SectionMeta; runtime: Runtime; uniforms: PatchedUniforms; coarse: boolean }) {
  const group = useRef<THREE.Group>(null);
  const hit = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => buildFishGeometry(runtime.cfg), [runtime.cfg]);
  const mats = useMemo(() => makeMaterials(runtime.cfg, true, uniforms), [runtime.cfg, uniforms]);
  const id = runtime.agent.id;
  const L = runtime.cfg.length;
  const hs = coarse ? 1.55 : 1.15;

  useFrame(() => {
    const a = runtime.agent;
    group.current?.position.copy(a.pos);
    group.current?.rotation.set(a.roll, a.yaw, a.pitch, 'YZX');
    if (hit.current) {
      hit.current.position.copy(a.pos);
      hit.current.rotation.set(0, a.yaw, 0);
    }
  });

  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (useStore.getState().machine.state !== 'idle') return;
    useStore.getState().setHovered(id);
  };
  const onOut = () => {
    if (useStore.getState().hovered === id) useStore.getState().setHovered(null);
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const s = useStore.getState();
    if (s.machine.state !== 'idle') return;
    s.setHovered(null);
    startCatch({ fishId: id, kind: 'section', section: meta.id });
  };

  return (
    <>
      <group ref={group} scale={L} name={id}>
        <mesh geometry={geo} material={mats} castShadow={false} />
      </group>
      <mesh
        ref={hit}
        onPointerOver={onOver}
        onPointerOut={onOut}
        onClick={onClick}
        scale={[Math.max(L * 0.62, 0.5) * hs, Math.max(L * 0.2, 0.32) * hs, Math.max(L * 0.22, 0.36) * hs]}
      >
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} />
      </mesh>
    </>
  );
}

function AmbientGroup({ species, runtimes, coarse }: { species: AmbientSpecies; runtimes: Runtime[]; coarse: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const hits = useRef<THREE.InstancedMesh>(null);
  const cfg = SPECIES[species];
  const geo = useMemo(() => {
    const g = buildFishGeometry(cfg).clone();
    g.setAttribute('aSwim', new THREE.InstancedBufferAttribute(new Float32Array(runtimes.length * 4), 4));
    return g;
  }, [cfg, runtimes.length]);
  const mats = useMemo(() => makeMaterials(cfg, false), [cfg]);

  useEffect(() => () => geo.dispose(), [geo]);

  useFrame(() => {
    const m = mesh.current;
    const h = hits.current;
    if (!m || !h) return;
    const attr = geo.attributes.aSwim as THREE.InstancedBufferAttribute;
    runtimes.forEach((r, i) => {
      const a = r.agent;
      euler.set(a.roll, a.yaw, a.pitch);
      quat.setFromEuler(euler);
      scl.setScalar(cfg.length);
      mtx.compose(a.pos, quat, scl);
      m.setMatrixAt(i, mtx);
      attr.setXYZW(i, r.phase, r.amp, 0, r.bend);
      euler.set(0, a.yaw, 0);
      quat.setFromEuler(euler);
      ambientHitScale(cfg.length, coarse, scl);
      mtx.compose(a.pos, quat, scl);
      h.setMatrixAt(i, mtx);
    });
    m.instanceMatrix.needsUpdate = true;
    h.instanceMatrix.needsUpdate = true;
    // three.js caches an instanced mesh's bounding sphere on the first raycast and never refreshes it,
    // so fish that swam outside it stopped responding to hover and clicks. Recompute it every frame.
    h.boundingSphere = null;
    attr.needsUpdate = true;
  });

  const idOf = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.instanceId !== undefined ? runtimes[e.instanceId]?.agent.id : undefined);
  return (
    <>
      <instancedMesh ref={mesh} args={[geo, mats, runtimes.length]} frustumCulled={false} />
      <instancedMesh
        ref={hits}
        args={[undefined, undefined, runtimes.length]}
        frustumCulled={false}
        onPointerMove={(e) => {
          e.stopPropagation();
          const id = idOf(e);
          if (id && useStore.getState().machine.state === 'idle') useStore.getState().setHovered(id);
        }}
        onPointerOut={() => {
          const h = useStore.getState().hovered;
          if (h?.startsWith(`ambient:${species}`)) useStore.getState().setHovered(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          const id = idOf(e);
          const s = useStore.getState();
          if (!id || s.machine.state !== 'idle') return;
          s.setHovered(null);
          startCatch({ fishId: id, kind: 'ambient' });
        }}
      >
        <sphereGeometry args={[1, 10, 6]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} />
      </instancedMesh>
    </>
  );
}

export function FishSchool({ mobile, coarse }: { mobile: boolean; coarse: boolean }) {
  const camera = useThree((s) => s.camera);

  const section = useMemo(
    () =>
      SECTIONS.map((meta, i) => {
        const cfg = SPECIES[meta.species];
        const seed = (i + 1) * 0.173;
        const agent = createAgent({
          id: sectionFishId(meta.id),
          species: meta.species,
          behaviour: cfg.behaviour,
          radius: cfg.length * 0.32,
          cruise: cfg.speed,
          zone: CLICK_ZONE,
          depthPref: cfg.depthPref,
          seed,
          pos: initialPos(CLICK_ZONE, i, SECTIONS.length, seed),
        });
        return { meta, uniforms: makeFishUniforms(), runtime: { agent, cfg, phase: seed * 10, amp: cfg.swimAmp, bend: 0, hover: 0, jump: null } as Runtime };
      }),
    [],
  );

  const ambient = useMemo(() => {
    const groups: { species: AmbientSpecies; runtimes: Runtime[] }[] = [];
    const mix = AMBIENT_MIX[mobile ? 'mobile' : 'desktop'];
    const nNear = mix.reduce((t, m) => t + m[1], 0);
    const nFar = mix.reduce((t, m) => t + m[2], 0);
    let k = 0;
    let iNear = 0;
    let iFar = 0;
    for (const [species, near, far] of mix) {
      const cfg = SPECIES[species];
      const runtimes: Runtime[] = [];
      for (let j = 0; j < near + far; j++) {
        const seed = 0.37 + k++ * 0.6180339;
        const isNear = j < near;
        const zone = isNear ? AMBIENT_NEAR_ZONE : AMBIENT_ZONE;
        const agent = createAgent({
          id: `ambient:${species}:${j}`,
          species,
          behaviour: cfg.behaviour === 'ambientBottom' ? 'ambient' : cfg.behaviour,
          radius: cfg.length * 0.3,
          cruise: cfg.speed,
          zone,
          depthPref: cfg.depthPref,
          seed: seed % 1,
          pos: isNear ? initialPos(zone, iNear++, nNear, seed) : initialPos(zone, iFar++, nFar, seed),
        });
        runtimes.push({ agent, cfg, phase: seed * 7, amp: cfg.swimAmp, bend: 0, hover: 0, jump: null });
      }
      groups.push({ species, runtimes });
    }
    return groups;
  }, [mobile]);

  const all = useMemo(() => [...section.map((s) => s.runtime), ...ambient.flatMap((g) => g.runtimes)], [section, ambient]);
  const agents = useMemo(() => all.map((r) => r.agent), [all]);

  useEffect(() => {
    refs.agents.clear();
    for (const r of all) refs.agents.set(r.agent.id, r.agent);
    return () => refs.agents.clear();
  }, [all]);

  const st = useRef({ anchors: null as Anchors | null, targetId: null as string | null, prevState: 'idle' as FishingState, nextJump: 25 + Math.random() * 20 });

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const t = SU.uTime.value;
    const s = useStore.getState();
    const { state, target } = s.machine;
    const p = phaseProgress();
    const night = U.night.value as number;
    const run = st.current;

    // ---- catch control ----
    const targetRt = target ? all.find((r) => r.agent.id === target.fishId) : undefined;
    if (state !== run.prevState) {
      if (state === 'idle' && run.targetId) {
        const r = all.find((x) => x.agent.id === run.targetId);
        if (r) {
          r.agent.controlled = false;
          r.agent.returning = true;
          const dir = run.anchors?.releaseDir ?? new THREE.Vector3(0, 0, -1);
          r.agent.vel.copy(dir).multiplyScalar(Math.max(r.cfg.speed * 1.4, 0.5));
          r.agent.vel.y = -0.1;
          r.agent.mode = 'cruise';
        }
        run.anchors = null;
        refs.anchors = null;
        run.targetId = null;
      }
      run.prevState = state;
    }
    if (targetRt && CATCH_STATES.has(state)) {
      const a = targetRt.agent;
      if (run.targetId !== a.id || !run.anchors) {
        run.targetId = a.id;
        run.anchors = makeAnchors(a.pos, a.yaw);
        refs.anchors = run.anchors;
        refs.lureTarget.copy(run.anchors.lureLand);
        targetRt.jump = null;
      }
      a.controlled = true;
      fishPose(state, p, run.anchors, t, tmpPose);
      const k = 1 - Math.exp(-dt * (state === 'targeting' ? 6 : 16));
      v.copy(a.pos);
      a.pos.lerp(tmpPose.pos, k);
      a.vel.copy(a.pos).sub(v).divideScalar(Math.max(dt, 1e-4));
      const dy = Math.atan2(Math.sin(tmpPose.yaw - a.yaw), Math.cos(tmpPose.yaw - a.yaw));
      a.yaw += dy * Math.min(1, dt * 10);
      a.pitch += (tmpPose.pitch - a.pitch) * Math.min(1, dt * 8);
      a.roll += (tmpPose.roll - a.roll) * Math.min(1, dt * 8);
      targetRt.amp += (tmpPose.amp - targetRt.amp) * Math.min(1, dt * 6);
      targetRt.bend = tmpPose.bend;
      targetRt.phase += tmpPose.freq * dt;
      mouthOf(targetRt, refs.mouth);
    }

    // ---- ambient jump (a smallmouth breaks the surface every 30–60 s) ----
    run.nextJump -= dt;
    if (run.nextJump <= 0 && !s.reducedMotion) {
      run.nextJump = 30 + Math.random() * 30;
      const candidates = all.filter((r) => r.agent.species === 'smallmouthBass' && !r.agent.controlled && r.agent.id !== target?.fishId);
      const r = candidates[Math.floor(Math.random() * candidates.length)];
      if (r) {
        r.jump = { t: 0, from: r.agent.pos.clone(), dir: new THREE.Vector3(Math.cos(r.agent.yaw), 0, -Math.sin(r.agent.yaw)) };
        r.agent.controlled = true;
      }
    }

    const avoid = run.anchors && state !== 'idle' ? run.anchors.start : null;
    const steerCtx = { agents, obstacles: OBSTACLES, lakeDepth, avoid, camera: camera.position, cover: COVER };

    for (const r of all) {
      const a = r.agent;
      if (r.jump) {
        r.jump.t += dt / 1.3;
        const u = r.jump.t;
        const prevY = a.pos.y;
        a.pos.copy(r.jump.from).addScaledVector(r.jump.dir, u * 2.2);
        const rise = THREE.MathUtils.smoothstep(u, 0, 0.35);
        const arc = Math.sin(Math.PI * THREE.MathUtils.clamp((u - 0.35) / 0.35, 0, 1));
        a.pos.y = THREE.MathUtils.lerp(r.jump.from.y, -0.15, rise) + arc * 0.75 - THREE.MathUtils.smoothstep(u, 0.7, 1) * 0.6;
        a.pitch = THREE.MathUtils.clamp((a.pos.y - prevY) / Math.max(dt, 1e-4) * 0.35, -0.9, 0.9);
        if (prevY < 0 && a.pos.y >= 0) splash(a.pos.clone().setY(0), 0.7);
        if (prevY > 0 && a.pos.y <= 0) splash(a.pos.clone().setY(0), 0.9);
        r.phase += 14 * dt;
        r.amp = 0.1;
        if (u >= 1) {
          r.jump = null;
          a.controlled = false;
          a.vel.set(Math.cos(a.yaw), -0.2, -Math.sin(a.yaw)).multiplyScalar(a.cruise);
          a.pitch = 0;
        }
        continue;
      }
      if (a.controlled) continue;
      const isHovered = s.hovered === a.id && state === 'idle';
      a.hoverSlow += ((isHovered ? 1 : 0) - a.hoverSlow) * Math.min(1, dt * 4);
      let mul = 1;
      if (a.species === 'walleye') mul *= 1 + night * 0.8;
      if (s.reducedMotion) mul *= 0.55;
      a.speedMul = mul;
      stepAgent(a, steerCtx, dt, t);
      const sp = a.vel.length();
      const rel = THREE.MathUtils.clamp(sp / Math.max(r.cfg.speed, 0.05), 0, 4);
      const freq = r.cfg.swimFreq * (0.45 + rel * 0.55);
      r.phase += freq * dt;
      const ampT = r.cfg.swimAmp * THREE.MathUtils.clamp(0.55 + rel * 0.35, 0.4, 1.8);
      r.amp += (ampT - r.amp) * Math.min(1, dt * 3);
      r.bend += (THREE.MathUtils.clamp(-a.yawRate * 0.06, -0.06, 0.06) - r.bend) * Math.min(1, dt * 4);
    }

    // ---- section fish uniforms + water cues ----
    section.forEach(({ runtime: r, uniforms }, i) => {
      const a = r.agent;
      if (a.controlled && !r.jump && run.targetId !== a.id) orient(a, dt);
      const hovered = s.hovered === a.id && state === 'idle';
      r.hover += ((hovered ? 1 : 0) - r.hover) * Math.min(1, dt * 6);
      uniforms.uHover.value = r.hover;
      uniforms.uSwimPhase.value = r.phase;
      uniforms.uSwimAmp.value = r.amp;
      uniforms.uSwimBend.value = r.bend;
      uniforms.uEyeGlow.value = r.cfg.id === 'walleye' ? 1 : 0.15;
      const cue = SU.uCues.value[i];
      const wantCue = state === 'idle' ? (hovered ? 1.8 : 1) : 0;
      const z = cue.z + (wantCue - cue.z) * Math.min(1, dt * 3);
      cue.set(a.pos.x, a.pos.z, z, r.cfg.length * 0.55 + 0.25);
    });
  });

  return (
    <group name="fish">
      {section.map(({ meta, runtime, uniforms }) => (
        <SectionFish key={meta.id} meta={meta} runtime={runtime} uniforms={uniforms} coarse={coarse} />
      ))}
      {ambient.map((g) => (
        <AmbientGroup key={g.species} species={g.species} runtimes={g.runtimes} coarse={coarse} />
      ))}
    </group>
  );
}

