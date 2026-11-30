/** Time-of-day life: dragonflies (day), low mist (dusk), fireflies (night) and a passing loon. */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MAX_DT } from '../state/clock';
import { useStore } from '../state/store';
import { SU, U } from './env/environment';
import { rng } from './geo';
import { ripple } from './sceneRefs';
import { NOISE } from './shaders/chunks';

function Dragonflies({ count = 4 }: { count?: number }) {
  const group = useRef<THREE.Group>(null);
  const flies = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: count }, (_, i) => ({
      home: new THREE.Vector3(-6.2 + r() * 2.5, 0.7 + r() * 0.6, 2 + r() * 4 - i * 0.4),
      seed: r() * 100,
    }));
  }, [count]);
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: '#2d6f8f', metalness: 0.6, roughness: 0.3 }),
      wing: new THREE.MeshStandardMaterial({ color: '#dfefff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, roughness: 0.1 }),
    }),
    [],
  );
  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const amt = U.dragonflies.value as number;
    g.visible = amt > 0.05;
    if (!g.visible) return;
    const t = SU.uTime.value;
    g.children.forEach((c, i) => {
      const f = flies[i];
      // hover-and-dart flight: piecewise targets that change every ~1.6 s
      const seg = Math.floor(t / 1.6 + f.seed);
      const r = rng(seg * 31 + i);
      const target = new THREE.Vector3(f.home.x + (r() - 0.5) * 2.4, f.home.y + (r() - 0.5) * 0.5, f.home.z + (r() - 0.5) * 2.4);
      c.position.lerp(target, 0.06);
      c.position.y += Math.sin(t * 9 + f.seed) * 0.002;
      c.lookAt(target.x, c.position.y, target.z);
      c.scale.setScalar(amt);
      const wings = c.children.slice(1);
      wings.forEach((w, k) => (w.rotation.z = Math.sin(t * 60 + k) * 0.5 * (k % 2 ? 1 : -1)));
    });
  });
  return (
    <group ref={group}>
      {flies.map((f, i) => (
        <group key={i} position={f.home}>
          <mesh material={mats.body} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.006, 0.004, 0.09, 5]} />
          </mesh>
          {[-1, 1].map((s) =>
            [0.01, -0.01].map((z) => (
              <mesh key={`${s}${z}`} material={mats.wing} position={[0.03 * s, 0.004, z]} scale={[0.06, 1, 0.012]}>
                <planeGeometry args={[1, 1]} />
              </mesh>
            )),
          )}
        </group>
      ))}
    </group>
  );
}

function Fireflies({ count = 60 }: { count?: number }) {
  const { geo, mat } = useMemo(() => {
    const r = rng(5);
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      // along the near shore, the cattails and the granite point
      const zone = r();
      if (zone < 0.45) pos.set([-8 + r() * 6, 0.4 + r() * 1.6, -2 + r() * 10], i * 3);
      else if (zone < 0.75) pos.set([-26 + r() * 10, 0.8 + r() * 3, -32 + r() * 18], i * 3);
      else pos.set([0 + r() * 6, 0.5 + r() * 1.5, 4 + r() * 6], i * 3);
      seed[i] = r() * 100;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: SU.uTime, u_fireflies: U.fireflies },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        varying float vA;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.4 + aSeed) * 0.5;
          p.y += sin(uTime * 0.6 + aSeed * 1.3) * 0.25;
          p.z += cos(uTime * 0.35 + aSeed * 0.7) * 0.5;
          float blink = pow(max(sin(uTime * 1.3 + aSeed * 3.0), 0.0), 6.0);
          vA = blink;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = (2.0 + blink * 5.0) * (30.0 / -mv.z) + 1.5;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float u_fireflies;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * (0.15 + vA) * u_fireflies;
          gl_FragColor = vec4(vec3(1.0, 0.9, 0.45) * 2.2, a);
        }`,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { geo, mat };
  }, [count]);
  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={9} />;
}

function Mist() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: SU.uTime, u_mist: U.mist, u_fogColor: U.fogColor, u_hemiIntensity: U.hemiIntensity },
        vertexShader: /* glsl */ `
          varying vec3 vW;
          void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float u_mist; uniform vec3 u_fogColor; uniform float u_hemiIntensity;
          varying vec3 vW;
          ${NOISE}
          void main() {
            float n = gfFbm(vW.xz * 0.06 + vec2(uTime * 0.012, uTime * 0.004));
            float d = length(cameraPosition.xz - vW.xz);
            float a = smoothstep(0.38, 0.75, n) * u_mist * 0.32 * smoothstep(6.0, 20.0, d) * (1.0 - smoothstep(90.0, 160.0, d));
            vec3 c = mix(u_fogColor, vec3(1.0), 0.25) * (0.7 + u_hemiIntensity * 0.3);
            gl_FragColor = vec4(c, a);
            #include <colorspace_fragment>
          }`,
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  useFrame(() => {
    mat.visible = (U.mist.value as number) > 0.01;
  });
  return (
    <group>
      {[0.25, 0.6].map((y, i) => (
        <mesh key={i} material={mat} rotation-x={-Math.PI / 2} position={[0, y, -60]} renderOrder={7}>
          <planeGeometry args={[400, 160]} />
        </mesh>
      ))}
    </group>
  );
}

/** A common loon paddles across the far water every minute or so. */
function Loon() {
  const g = useRef<THREE.Group>(null);
  const st = useRef({ t: -20, lastRipple: 0 });
  const mats = useMemo(
    () => ({
      black: new THREE.MeshStandardMaterial({ color: '#141617', roughness: 0.4 }),
      white: new THREE.MeshStandardMaterial({ color: '#e6e6e0', roughness: 0.5 }),
    }),
    [],
  );
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const s = st.current;
    s.t += dt;
    const period = 75;
    const u = s.t % period;
    const visible = u > 0 && u < 55;
    if (!g.current) return;
    g.current.visible = visible;
    if (!visible) return;
    const k = u / 55;
    g.current.position.set(THREE.MathUtils.lerp(-34, 30, k), Math.sin(s.t * 1.4) * 0.02, -46 + Math.sin(k * 3) * 2);
    g.current.rotation.y = -0.05 + Math.cos(k * 3) * 0.05;
    if (s.t - s.lastRipple > 1.4) {
      s.lastRipple = s.t;
      ripple(g.current.position.x - 0.4, g.current.position.z, 0.5);
    }
  });
  return (
    <group ref={g} scale={1.6}>
      <mesh material={mats.black} scale={[0.42, 0.13, 0.15]} position={[0, 0.05, 0]}>
        <sphereGeometry args={[1, 14, 10]} />
      </mesh>
      {/* checkered back hint */}
      <mesh material={mats.white} scale={[0.25, 0.02, 0.1]} position={[-0.05, 0.17, 0]}>
        <sphereGeometry args={[1, 10, 6]} />
      </mesh>
      <mesh material={mats.black} position={[0.33, 0.2, 0]} rotation-z={-0.35}>
        <cylinderGeometry args={[0.045, 0.06, 0.24, 8]} />
      </mesh>
      <mesh material={mats.white} position={[0.35, 0.22, 0]} rotation-z={-0.35} scale={[1, 0.15, 1]}>
        <cylinderGeometry args={[0.062, 0.062, 0.1, 10]} />
      </mesh>
      <mesh material={mats.black} position={[0.4, 0.32, 0]} scale={[0.09, 0.07, 0.065]}>
        <sphereGeometry args={[1, 10, 8]} />
      </mesh>
      <mesh material={mats.black} position={[0.5, 0.31, 0]} rotation-z={-Math.PI / 2}>
        <coneGeometry args={[0.018, 0.1, 6]} />
      </mesh>
    </group>
  );
}

export function Ambience({ quality }: { quality: 'high' | 'medium' | 'low' }) {
  const reduced = useStore((s) => s.reducedMotion);
  return (
    <group name="ambience">
      {!reduced && <Dragonflies count={quality === 'low' ? 2 : 4} />}
      <Fireflies count={quality === 'low' ? 25 : 60} />
      {quality !== 'low' && <Mist />}
      <Loon />
    </group>
  );
}
