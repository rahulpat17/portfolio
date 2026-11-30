/**
 * The fisherman. Uses /public/models/fisherman.glb (clips: idle, cast, reel, lift, release) when it is
 * listed in the model manifest; otherwise a procedurally built, procedurally animated angler.
 */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MAX_DT } from '../../state/clock';
import type { FishingState } from '../../state/fishingMachine';
import { phaseProgress, useStore } from '../../state/store';
import { loadGLB, loadManifest } from '../assets';
import { SU } from '../env/environment';
import { FISHERMAN_POS } from '../layout';
import { refs } from '../sceneRefs';
import { placeLimb, solveTwoBone } from './ik';
import { applyIdleLife, clonePose, POSES, targetPose, type Pose } from './poses';

export const ROOT_YAW = -0.22;

/** Shared outputs for the rod: base (right hand) and direction, in world space. */
export const rodRig = {
  base: new THREE.Vector3(),
  dir: new THREE.Vector3(0, 0.5, -1).normalize(),
};

function plaidTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9b2a24';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = 'rgba(20,14,16,0.82)';
  g.fillRect(0, 0, 128, 44);
  g.fillRect(0, 0, 44, 128);
  g.fillStyle = 'rgba(20,14,16,0.45)';
  g.fillRect(64, 0, 10, 128);
  g.fillRect(0, 64, 128, 10);
  g.fillStyle = 'rgba(230,200,150,0.35)';
  g.fillRect(90, 0, 3, 128);
  g.fillRect(0, 90, 128, 3);
  // woven grain
  for (let i = 0; i < 128; i += 2) {
    g.fillStyle = `rgba(0,0,0,${0.05 + (i % 4) * 0.02})`;
    g.fillRect(i, 0, 1, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** World-space aim yaw (root relative) toward the current lure target or hooked fish. */
function aimYawToward(root: THREE.Object3D, world: THREE.Vector3) {
  const local = root.worldToLocal(world.clone());
  return Math.atan2(-local.x, -local.z);
}

function ProceduralFisherman() {
  const root = useRef<THREE.Group>(null);
  const hips = useRef<THREE.Group>(null);
  const spine = useRef<THREE.Group>(null);
  const chest = useRef<THREE.Group>(null);
  const neck = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const limbs = useRef<Record<string, THREE.Mesh | null>>({});

  const mats = useMemo(() => {
    const flannel = new THREE.MeshStandardMaterial({ map: plaidTexture(), roughness: 0.92 });
    const waders = new THREE.MeshStandardMaterial({ color: '#4a4f36', roughness: 0.62 });
    const boots = new THREE.MeshStandardMaterial({ color: '#25221f', roughness: 0.55 });
    const skin = new THREE.MeshStandardMaterial({ color: '#b98667', roughness: 0.7 });
    const cap = new THREE.MeshStandardMaterial({ color: '#4f5338', roughness: 0.85 });
    const hair = new THREE.MeshStandardMaterial({ color: '#2a211b', roughness: 0.9 });
    const strap = new THREE.MeshStandardMaterial({ color: '#2b2c24', roughness: 0.6 });
    return { flannel, waders, boots, skin, cap, hair, strap };
  }, []);

  const state = useRef({
    pose: clonePose(POSES.idle),
    target: clonePose(POSES.idle),
    idleAmt: 1,
  });

  const v = useMemo(
    () => ({
      sL: new THREE.Vector3(),
      sR: new THREE.Vector3(),
      eL: new THREE.Vector3(),
      eR: new THREE.Vector3(),
      hL: new THREE.Vector3(),
      hR: new THREE.Vector3(),
      hipL: new THREE.Vector3(),
      hipR: new THREE.Vector3(),
      kL: new THREE.Vector3(),
      kR: new THREE.Vector3(),
      aL: new THREE.Vector3(-0.13, 0.09, 0.05),
      aR: new THREE.Vector3(0.14, 0.09, -0.08),
      tmp: new THREE.Vector3(),
      poleArmR: new THREE.Vector3(0.7, -0.8, 0.5),
      poleArmL: new THREE.Vector3(-0.7, -0.8, 0.5),
      poleLeg: new THREE.Vector3(0, 0.1, -1),
      wq: new THREE.Quaternion(),
    }),
    [],
  );

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const r = root.current;
    if (!r || !hips.current || !spine.current || !chest.current || !neck.current || !head.current) return;
    const s = useStore.getState();
    const mstate: FishingState = s.machine.state;
    const p = phaseProgress();
    const t = SU.uTime.value;
    const st = state.current;

    // Aim at the lure target / hooked fish
    const aimWorld = mstate === 'targeting' || mstate === 'casting' ? refs.lureTarget : refs.mouth;
    const aim = mstate === 'idle' ? POSES.idle.rodYaw : THREE.MathUtils.clamp(aimYawToward(r, aimWorld), -1.1, 1.1);

    targetPose(mstate, p, aim, st.target);
    // idle life fades in only while idle
    st.idleAmt += ((mstate === 'idle' ? 1 : 0) - st.idleAmt) * Math.min(1, dt * 2);
    applyIdleLife(st.target, t, st.idleAmt, s.reducedMotion);

    // Reel crank: left hand circles beside the reel
    if (mstate === 'reeling') {
      const a = t * 14;
      st.target.handL.set(st.target.handR.x - 0.1 + Math.cos(a) * 0.06, st.target.handR.y - 0.1 + Math.sin(a) * 0.06, st.target.handR.z + 0.05);
    }

    // Damp toward the target pose (fast enough for the cast snap, never a hard jump)
    const k = 1 - Math.exp(-dt * (mstate === 'casting' || mstate === 'hooked' ? 18 : 9));
    const P = st.pose;
    P.hipY += (st.target.hipY - P.hipY) * k;
    P.hipX += (st.target.hipX - P.hipX) * k;
    P.spineX += (st.target.spineX - P.spineX) * k;
    P.spineY += (st.target.spineY - P.spineY) * k;
    P.spineZ += (st.target.spineZ - P.spineZ) * k;
    P.headX += (st.target.headX - P.headX) * k;
    P.headY += (st.target.headY - P.headY) * k;
    P.handR.lerp(st.target.handR, k);
    P.handL.lerp(st.target.handL, mstate === 'reeling' ? Math.min(1, k * 2.5) : k);
    P.rodPitch += (st.target.rodPitch - P.rodPitch) * k;
    P.rodYaw += (st.target.rodYaw - P.rodYaw) * k;

    applyPose(P, t);
  });

  function applyPose(P: Pose, t: number) {
    const r = root.current!;
    hips.current!.position.set(P.hipX, P.hipY, 0);
    hips.current!.rotation.set(0, P.spineY * 0.25, -P.hipX * 0.6);
    spine.current!.rotation.set(P.spineX * 0.5, P.spineY * 0.35, P.spineZ * 0.6);
    const breath = 1 + Math.sin(t * 1.55) * 0.012;
    chest.current!.rotation.set(P.spineX * 0.5, P.spineY * 0.4, P.spineZ * 0.4);
    chest.current!.scale.set(1, breath, breath);
    neck.current!.rotation.set(P.headX * 0.3, P.headY * 0.3, 0);
    head.current!.rotation.set(P.headX * 0.7, P.headY * 0.7, 0);
    r.updateMatrixWorld(true);

    // Shoulders & hips in root-local space
    const toRoot = (obj: THREE.Object3D, local: THREE.Vector3, out: THREE.Vector3) => r.worldToLocal(obj.localToWorld(out.copy(local)));
    toRoot(chest.current!, v.tmp.set(-0.19, 0.22, 0.01), v.sL);
    toRoot(chest.current!, v.tmp.set(0.19, 0.22, 0.01), v.sR);
    toRoot(hips.current!, v.tmp.set(-0.095, -0.03, 0), v.hipL);
    toRoot(hips.current!, v.tmp.set(0.095, -0.03, 0), v.hipR);

    v.hR.copy(P.handR);
    v.hL.copy(P.handL);
    solveTwoBone(v.sR, v.hR, 0.3, 0.29, v.poleArmR, v.eR);
    solveTwoBone(v.sL, v.hL, 0.3, 0.29, v.poleArmL, v.eL);
    const ankleL = v.aL.clone();
    const ankleR = v.aR.clone();
    solveTwoBone(v.hipL, ankleL, 0.45, 0.43, v.poleLeg, v.kL);
    solveTwoBone(v.hipR, ankleR, 0.45, 0.43, v.poleLeg, v.kR);

    const L = limbs.current;
    placeLimb(L.upperR!, v.sR, v.eR);
    placeLimb(L.foreR!, v.eR, v.hR);
    placeLimb(L.upperL!, v.sL, v.eL);
    placeLimb(L.foreL!, v.eL, v.hL);
    placeLimb(L.thighL!, v.hipL, v.kL);
    placeLimb(L.shinL!, v.kL, ankleL);
    placeLimb(L.thighR!, v.hipR, v.kR);
    placeLimb(L.shinR!, v.kR, ankleR);
    L.elbowR!.position.copy(v.eR);
    L.elbowL!.position.copy(v.eL);
    L.handR!.position.copy(v.hR);
    L.handL!.position.copy(v.hL);
    L.kneeL!.position.copy(v.kL);
    L.kneeR!.position.copy(v.kR);

    // Rod rig + fish hold point (world)
    r.localToWorld(rodRig.base.copy(v.hR));
    const cp = Math.cos(P.rodPitch);
    rodRig.dir.set(-Math.sin(P.rodYaw) * cp, Math.sin(P.rodPitch), -Math.cos(P.rodYaw) * cp).transformDirection(r.matrixWorld);
    r.localToWorld(refs.hold.copy(v.hL).add(v.tmp.set(0.12, -0.05, -0.12)));
  }

  const setLimb = (k: string) => (m: THREE.Mesh | null) => {
    limbs.current[k] = m;
  };

  return (
    <group ref={root} position={FISHERMAN_POS} rotation-y={ROOT_YAW} name="fisherman">
      {/* Boots stay planted on the dock */}
      {[
        [-0.13, 0.05],
        [0.14, -0.08],
      ].map(([x, z], i) => (
        <mesh key={i} material={mats.boots} position={[x, 0.06, z - 0.04]} castShadow>
          <boxGeometry args={[0.13, 0.12, 0.3]} />
        </mesh>
      ))}
      <mesh ref={setLimb('thighL')} material={mats.waders} castShadow>
        <cylinderGeometry args={[0.085, 0.075, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('thighR')} material={mats.waders} castShadow>
        <cylinderGeometry args={[0.085, 0.075, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('shinL')} material={mats.waders} castShadow>
        <cylinderGeometry args={[0.074, 0.065, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('shinR')} material={mats.waders} castShadow>
        <cylinderGeometry args={[0.074, 0.065, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('kneeL')} material={mats.waders}>
        <sphereGeometry args={[0.078, 10, 8]} />
      </mesh>
      <mesh ref={setLimb('kneeR')} material={mats.waders}>
        <sphereGeometry args={[0.078, 10, 8]} />
      </mesh>

      <group ref={hips}>
        <mesh material={mats.waders} scale={[0.2, 0.13, 0.14]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        <group ref={spine} position={[0, 0.06, 0]}>
          {/* wader bib */}
          <mesh material={mats.waders} position={[0, 0.12, 0]} scale={[1.12, 1, 0.82]} castShadow>
            <capsuleGeometry args={[0.155, 0.12, 6, 14]} />
          </mesh>
          <group ref={chest} position={[0, 0.22, 0]}>
            <mesh material={mats.flannel} position={[0, 0.13, 0]} scale={[1.2, 1, 0.8]} castShadow>
              <capsuleGeometry args={[0.165, 0.2, 6, 16]} />
            </mesh>
            {/* suspenders over the flannel, seen from behind */}
            {[-1, 1].map((s) => (
              <mesh key={s} material={mats.strap} position={[0.08 * s, 0.14, 0.128]} rotation-z={0.1 * s}>
                <boxGeometry args={[0.035, 0.32, 0.012]} />
              </mesh>
            ))}
            <mesh material={mats.waders} position={[0, -0.02, 0.0]} scale={[1.16, 0.4, 0.84]}>
              <capsuleGeometry args={[0.16, 0.08, 4, 14]} />
            </mesh>
            {/* collar */}
            <mesh material={mats.flannel} position={[0, 0.315, 0]} rotation-x={Math.PI / 2}>
              <torusGeometry args={[0.065, 0.025, 8, 16]} />
            </mesh>
            {/* shoulder caps */}
            {[-1, 1].map((s) => (
              <mesh key={s} material={mats.flannel} position={[0.19 * s, 0.22, 0.01]}>
                <sphereGeometry args={[0.072, 12, 10]} />
              </mesh>
            ))}
            <group ref={neck} position={[0, 0.32, 0]}>
              <mesh material={mats.skin} position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.048, 0.052, 0.1, 10]} />
              </mesh>
              <group ref={head} position={[0, 0.14, 0]}>
                <mesh material={mats.skin} scale={[0.92, 1.05, 1]} castShadow>
                  <sphereGeometry args={[0.105, 20, 16]} />
                </mesh>
                <mesh material={mats.hair} position={[0, -0.01, 0.014]} scale={[0.95, 1, 1]}>
                  <sphereGeometry args={[0.106, 18, 14]} />
                </mesh>
                {[-1, 1].map((s) => (
                  <mesh key={s} material={mats.skin} position={[0.1 * s, -0.005, 0.005]} scale={[0.4, 1, 0.7]}>
                    <sphereGeometry args={[0.03, 8, 6]} />
                  </mesh>
                ))}
                {/* ball cap */}
                <mesh material={mats.cap} position={[0, 0.03, 0.004]} scale={[1, 0.72, 1.04]} castShadow>
                  <sphereGeometry args={[0.113, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
                </mesh>
                <mesh material={mats.cap} position={[0, 0.034, -0.115]} rotation-x={-0.14} scale={[0.86, 1, 0.95]}>
                  <cylinderGeometry args={[0.1, 0.1, 0.012, 20, 1, false, Math.PI / 2, Math.PI]} />
                </mesh>
                <mesh material={mats.cap} position={[0, 0.112, 0.004]}>
                  <sphereGeometry args={[0.012, 8, 6]} />
                </mesh>
                {/* strap opening at the back of the cap */}
                <mesh material={mats.hair} position={[0, 0.045, 0.112]} rotation-x={0.3}>
                  <boxGeometry args={[0.05, 0.022, 0.004]} />
                </mesh>
              </group>
            </group>
          </group>
        </group>
      </group>

      {/* arms (placed by IK every frame) */}
      <mesh ref={setLimb('upperR')} material={mats.flannel} castShadow>
        <cylinderGeometry args={[0.058, 0.05, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('foreR')} material={mats.flannel} castShadow>
        <cylinderGeometry args={[0.05, 0.042, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('upperL')} material={mats.flannel} castShadow>
        <cylinderGeometry args={[0.058, 0.05, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('foreL')} material={mats.flannel} castShadow>
        <cylinderGeometry args={[0.05, 0.042, 1, 10]} />
      </mesh>
      <mesh ref={setLimb('elbowR')} material={mats.flannel}>
        <sphereGeometry args={[0.052, 10, 8]} />
      </mesh>
      <mesh ref={setLimb('elbowL')} material={mats.flannel}>
        <sphereGeometry args={[0.052, 10, 8]} />
      </mesh>
      <mesh ref={setLimb('handR')} material={mats.skin} scale={[0.85, 1, 0.75]} castShadow>
        <sphereGeometry args={[0.045, 10, 8]} />
      </mesh>
      <mesh ref={setLimb('handL')} material={mats.skin} scale={[0.85, 1, 0.75]} castShadow>
        <sphereGeometry args={[0.045, 10, 8]} />
      </mesh>
    </group>
  );
}

const CLIP_FOR: Record<FishingState, string> = {
  idle: 'idle',
  targeting: 'idle',
  casting: 'cast',
  hooked: 'reel',
  reeling: 'reel',
  landed: 'lift',
  panelOpen: 'lift',
  releasing: 'release',
};

function GLBFisherman({ gltf }: { gltf: GLTF }) {
  const group = useRef<THREE.Group>(null);
  const mixer = useMemo(() => new THREE.AnimationMixer(gltf.scene), [gltf]);
  const bones = useMemo(() => {
    let right: THREE.Object3D | null = null;
    let left: THREE.Object3D | null = null;
    gltf.scene.traverse((o) => {
      if (!right && /(right.?hand|hand.?r\b|hand_r)/i.test(o.name)) right = o;
      if (!left && /(left.?hand|hand.?l\b|hand_l)/i.test(o.name)) left = o;
      const m = o as THREE.Mesh;
      if (m.isMesh) m.castShadow = true;
    });
    return { right: right as THREE.Object3D | null, left: left as THREE.Object3D | null };
  }, [gltf]);
  const current = useRef<THREE.AnimationAction | null>(null);
  const pose = useRef(clonePose(POSES.idle));

  useEffect(() => () => void mixer.stopAllAction(), [mixer]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const s = useStore.getState();
    const clipName = CLIP_FOR[s.machine.state];
    const clip = gltf.animations.find((a) => a.name.toLowerCase() === clipName);
    if (clip) {
      const action = mixer.clipAction(clip);
      if (current.current !== action) {
        action.reset().fadeIn(0.25).play();
        current.current?.fadeOut(0.25);
        current.current = action;
      }
    }
    mixer.update(dt);
    const g = group.current!;
    g.updateMatrixWorld(true);
    targetPose(s.machine.state, phaseProgress(), POSES.idle.rodYaw, pose.current);
    if (bones.right) bones.right.getWorldPosition(rodRig.base);
    else g.localToWorld(rodRig.base.copy(pose.current.handR));
    if (bones.left) bones.left.getWorldPosition(refs.hold);
    else g.localToWorld(refs.hold.copy(pose.current.handL));
    const cp = Math.cos(pose.current.rodPitch);
    rodRig.dir.set(-Math.sin(pose.current.rodYaw) * cp, Math.sin(pose.current.rodPitch), -Math.cos(pose.current.rodYaw) * cp).transformDirection(g.matrixWorld);
  });

  return (
    <group ref={group} position={FISHERMAN_POS} rotation-y={ROOT_YAW}>
      <primitive object={gltf.scene} />
    </group>
  );
}

export function Fisherman() {
  const gl = useThree((s) => s.gl);
  const [gltf, setGltf] = useState<GLTF | null>(null);
  useEffect(() => {
    let alive = true;
    void loadManifest().then(async (m) => {
      if (!m.fisherman) return;
      const g = await loadGLB(m.fisherman, gl);
      if (alive && g) setGltf(g);
    });
    return () => {
      alive = false;
    };
  }, [gl]);
  return gltf ? <GLBFisherman gltf={gltf} /> : <ProceduralFisherman />;
}
