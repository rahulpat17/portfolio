/** Lighting / fog / time-of-day tween, the camera rig, and readiness signalling. */
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';
import { MAX_DT } from '../state/clock';
import { useStore } from '../state/store';
import { setEnvTarget, SU, U, updateEnv } from './env/environment';
import { CAMERA, FISHERMAN_POS } from './layout';
import { refs } from './sceneRefs';

export function EnvironmentController({ shadowSize }: { shadowSize: number }) {
  const sun = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const scene = useThree((s) => s.scene);

  useLayoutEffect(() => {
    setEnvTarget(useStore.getState().timeOfDay, true);
    scene.fog = new THREE.FogExp2((U.fogColor.value as THREE.Color).getHex(), U.fogDensity.value as number);
    return useStore.subscribe((s, prev) => {
      if (s.timeOfDay !== prev.timeOfDay) setEnvTarget(s.timeOfDay);
    });
  }, [scene]);

  useLayoutEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.target.position.set(0, 0, -6);
    l.target.updateMatrixWorld();
  }, []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    SU.uTime.value += dt;
    updateEnv(dt);
    const dir = U.sunDir.value as THREE.Vector3;
    if (sun.current) {
      sun.current.position.set(dir.x * 60, Math.max(dir.y, 0.06) * 60, dir.z * 60 - 6);
      sun.current.color.copy(U.lightColor.value as THREE.Color);
      sun.current.intensity = U.lightIntensity.value as number;
    }
    if (hemi.current) {
      hemi.current.color.copy(U.hemiSky.value as THREE.Color);
      hemi.current.groundColor.copy(U.hemiGround.value as THREE.Color);
      hemi.current.intensity = U.hemiIntensity.value as number;
    }
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) {
      fog.color.copy(U.fogColor.value as THREE.Color);
      fog.density = U.fogDensity.value as number;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={sun}
        castShadow={shadowSize > 0}
        shadow-mapSize={[shadowSize || 512, shadowSize || 512]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={140}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
    </>
  );
}

const lerpV = (a: THREE.Vector3, b: THREE.Vector3, t: number, out: THREE.Vector3) => out.copy(a).lerp(b, t);

export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const cur = useRef({ pos: CAMERA.landscape.pos.clone(), target: CAMERA.landscape.target.clone(), init: false });
  const tmp = useRef({ basePos: new THREE.Vector3(), baseTarget: new THREE.Vector3(), focus: new THREE.Vector3(), p: new THREE.Vector3(), t: new THREE.Vector3() });

  useEffect(() => {
    refs.camera = camera;
    const update = () => (refs.canvasRect = gl.domElement.getBoundingClientRect());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [camera, gl, size]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const s = useStore.getState();
    const state = s.machine.state;
    const reduced = s.reducedMotion;
    const aspect = size.width / Math.max(size.height, 1);
    // 0 = landscape, 1 = portrait (blend for in-between shapes)
    const portrait = THREE.MathUtils.clamp((1.25 - aspect) / 0.6, 0, 1);
    const T = tmp.current;
    lerpV(CAMERA.landscape.pos, CAMERA.portrait.pos, portrait, T.basePos);
    lerpV(CAMERA.landscape.target, CAMERA.portrait.target, portrait, T.baseTarget);
    // Keep at least ~64° of horizontal view on narrower screens
    const minFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(32)) / aspect));
    const fov = Math.min(Math.max(THREE.MathUtils.lerp(CAMERA.landscape.fov, CAMERA.portrait.fov, portrait), minFov), 75);

    T.p.copy(T.basePos);
    T.t.copy(T.baseTarget);
    // Follow the action, gently
    if (!reduced) {
      if (state === 'casting' || state === 'hooked') {
        T.focus.copy(refs.lure);
        T.t.lerp(T.focus, 0.22);
      } else if (state === 'reeling') {
        T.t.lerp(refs.mouth, 0.25);
        T.p.lerp(FISHERMAN_POS, 0.08);
      } else if (state === 'landed' || state === 'panelOpen') {
        T.t.lerp(refs.hold, 0.55);
        T.p.lerp(refs.hold, 0.32);
        T.p.y += 0.2;
      } else if (state === 'releasing') {
        T.t.lerp(refs.hold, 0.3);
        T.p.lerp(FISHERMAN_POS, 0.12);
      }
    }
    const t = SU.uTime.value;
    if (!reduced && state === 'idle') {
      // subtle breathing sway
      T.p.x += Math.sin(t * 0.21) * 0.06;
      T.p.y += Math.sin(t * 0.33) * 0.035;
      T.t.x += Math.sin(t * 0.17 + 1) * 0.05;
    }
    // Clamp to a box around the base pose (no free orbit, ever)
    T.p.x = THREE.MathUtils.clamp(T.p.x, T.basePos.x - 2.5, T.basePos.x + 1.5);
    T.p.y = THREE.MathUtils.clamp(T.p.y, T.basePos.y - 1.6, T.basePos.y + 0.6);
    T.p.z = THREE.MathUtils.clamp(T.p.z, T.basePos.z - 4, T.basePos.z + 0.5);

    const c = cur.current;
    if (!c.init) {
      c.pos.copy(T.p);
      c.target.copy(T.t);
      c.init = true;
    }
    const k = 1 - Math.exp(-dt * (state === 'landed' || state === 'panelOpen' ? 2.2 : 1.8));
    c.pos.lerp(T.p, k);
    c.target.lerp(T.t, k);
    camera.position.copy(c.pos);
    if (refs.shake > 0.001 && !reduced) {
      camera.position.x += (Math.random() - 0.5) * 0.05 * refs.shake;
      camera.position.y += (Math.random() - 0.5) * 0.05 * refs.shake;
      refs.shake *= Math.exp(-dt * 7);
    } else refs.shake = 0;
    camera.lookAt(c.target);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
}

/** Compiles shaders, waits for a couple of frames, then tells the UI the scene is ready. */
export function SceneReady({ onProgress, onCompiled }: { onProgress: (p: number) => void; onCompiled: () => void }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const frames = useRef(-1);
  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as { __scene: THREE.Scene }).__scene = scene;
    let alive = true;
    onProgress(0.82);
    const done = () => {
      if (!alive) return;
      onProgress(0.94);
      frames.current = 0;
      onCompiled();
    };
    // Let React/r3f finish mounting (and the env controller set fog) before compiling.
    const t = window.setTimeout(() => {
      // Parallel compile where the GPU supports it; a plain compile otherwise (avoids a three.js warning).
      if (gl.extensions.has('KHR_parallel_shader_compile')) gl.compileAsync(scene, camera).then(done, done);
      else {
        gl.compile(scene, camera);
        done();
      }
    }, 50);
    return () => {
      alive = false;
      window.clearTimeout(t);
    };
  }, [gl, scene, camera, onProgress, onCompiled]);
  useFrame(() => {
    if (frames.current < 0) return;
    frames.current++;
    if (frames.current === 3) {
      onProgress(1);
      useStore.getState().setSceneReady();
    }
  });
  return null;
}
