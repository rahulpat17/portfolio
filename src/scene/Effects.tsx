/** Splash particles, and the director that fires splashes / ripples / camera nudges during a catch. */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MAX_DT } from '../state/clock';
import type { FishingState } from '../state/fishingMachine';
import { phaseProgress, useStore } from '../state/store';
import { U } from './env/environment';
import { LANDING } from './layout';
import { onSplash, refs, ripple, splash } from './sceneRefs';

const MAX = 420;

const vert = /* glsl */ `
attribute float aLife;
attribute float aSize;
varying float vLife;
void main() {
  vLife = aLife;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * (300.0 / -mv.z) * smoothstep(0.0, 0.15, aLife);
  gl_Position = projectionMatrix * mv;
}`;
const frag = /* glsl */ `
uniform vec3 uColor;
varying float vLife;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.15, d) * min(vLife * 2.0, 1.0) * 0.85;
  gl_FragColor = vec4(uColor, a);
}`;

export function Splashes() {
  const pts = useRef<THREE.Points>(null);
  const sim = useMemo(() => {
    const pos = new Float32Array(MAX * 3).fill(-999);
    const vel = new Float32Array(MAX * 3);
    const life = new Float32Array(MAX);
    const size = new Float32Array(MAX);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: { uColor: { value: new THREE.Color('#e9f3f5') } },
      transparent: true,
      depthWrite: false,
    });
    return { pos, vel, life, size, g, m, next: 0 };
  }, []);

  useEffect(() => {
    const off = onSplash(({ pos, size }) => {
        const n = Math.round(14 + size * 26);
        for (let i = 0; i < n; i++) {
          const k = sim.next;
          sim.next = (sim.next + 1) % MAX;
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * 0.12 * size;
          sim.pos[k * 3] = pos.x + Math.cos(a) * r;
          sim.pos[k * 3 + 1] = Math.max(pos.y, 0) + 0.02;
          sim.pos[k * 3 + 2] = pos.z + Math.sin(a) * r;
          const out = (0.5 + Math.random() * 1.1) * size;
          sim.vel[k * 3] = Math.cos(a) * out;
          sim.vel[k * 3 + 1] = (1.4 + Math.random() * 2.4) * Math.sqrt(size);
          sim.vel[k * 3 + 2] = Math.sin(a) * out;
          sim.life[k] = 0.6 + Math.random() * 0.5;
          sim.size[k] = (0.03 + Math.random() * 0.05) * (0.7 + size * 0.5);
        }
      });
    return () => {
      off();
    };
  }, [sim]);

  useEffect(() => () => {
    sim.g.dispose();
    sim.m.dispose();
  }, [sim]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    let any = false;
    for (let k = 0; k < MAX; k++) {
      if (sim.life[k] <= 0) continue;
      any = true;
      sim.life[k] -= dt;
      sim.vel[k * 3 + 1] -= 9.8 * dt;
      sim.pos[k * 3] += sim.vel[k * 3] * dt;
      sim.pos[k * 3 + 1] += sim.vel[k * 3 + 1] * dt;
      sim.pos[k * 3 + 2] += sim.vel[k * 3 + 2] * dt;
      if (sim.pos[k * 3 + 1] < 0 && sim.vel[k * 3 + 1] < 0) sim.life[k] = Math.min(sim.life[k], 0.05);
      if (sim.life[k] <= 0) sim.pos[k * 3 + 1] = -999;
    }
    if (any) {
      sim.g.attributes.position.needsUpdate = true;
      sim.g.attributes.aLife.needsUpdate = true;
      sim.g.attributes.aSize.needsUpdate = true;
    }
    const night = U.night.value as number;
    (sim.m.uniforms.uColor.value as THREE.Color).setRGB(0.92 - night * 0.45, 0.96 - night * 0.4, 0.97 - night * 0.25);
  });

  return <points ref={pts} geometry={sim.g} material={sim.m} frustumCulled={false} renderOrder={8} />;
}

/** Fires one-shot effects at the right moments of the catch. */
export function CatchFX() {
  const st = useRef({ prev: 'idle' as FishingState, prevP: 0, nextReelSplash: 0 });
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    const s = useStore.getState();
    const state = s.machine.state;
    const p = phaseProgress();
    const run = st.current;
    const a = refs.anchors;
    const entered = state !== run.prev;
    const crossed = (x: number) => (entered ? p >= x && 0 <= x : run.prevP < x && p >= x);

    if (a) {
      if (state === 'hooked') {
        if (entered) splash(a.lureLand, 0.45);
        if (crossed(0.33)) {
          splash(a.hookPos.clone().setY(0), 1.0);
          if (!s.reducedMotion) refs.shake = 1;
        }
      }
      if (state === 'reeling') {
        run.nextReelSplash -= dt;
        if (run.nextReelSplash <= 0 && refs.mouth.y > -0.2) {
          run.nextReelSplash = 0.35 + Math.random() * 0.3;
          splash(refs.mouth.clone().setY(0), 0.45);
        }
      }
      if (state === 'landed' && entered && run.prev === 'reeling') splash(LANDING.clone().setY(0), 0.8);
      if (state === 'releasing' && run.prev !== 'idle') {
        if (crossed(0.45)) splash(LANDING.clone().setY(0), 0.8);
        if (crossed(0.62)) {
          const tail = LANDING.clone().addScaledVector(a.releaseDir, 0.9).setY(0);
          splash(tail, 0.6);
          ripple(tail.x, tail.z, 1.2);
        }
      }
    }
    run.prev = state;
    run.prevP = p;
  });
  return null;
}
