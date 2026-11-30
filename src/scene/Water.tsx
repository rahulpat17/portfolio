import { useMemo } from 'react';
import * as THREE from 'three';
import { envUniforms } from './env/environment';
import { NOISE, SKY_BASE, SKY_UNIFORMS } from './shaders/chunks';

const vert = /* glsl */ `
varying vec3 vWorld;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const frag = /* glsl */ `
varying vec3 vWorld;
uniform float uTime;
uniform vec4 uRipples[10];
uniform vec4 uCues[5];
uniform vec3 uLanternPos;
uniform vec3 u_waterShallow;
uniform vec3 u_waterDeep;
uniform float u_waterReflect;
uniform float u_waterSpec;
uniform vec3 u_lightColor;
uniform float u_lightIntensity;
uniform float u_hemiIntensity;
uniform float u_night;
uniform float u_lantern;
uniform float u_cue;
uniform float uDetail;
${SKY_UNIFORMS}
${NOISE}
${SKY_BASE}
#include <fog_pars_fragment>

vec2 waveGrad(vec2 p, float t, float detail) {
  vec2 g = vec2(0.0);
  // Directional swell
  g += 0.030 * 0.55 * vec2(0.80, 0.60) * cos(dot(vec2(0.80, 0.60), p) * 0.55 + t * 0.9);
  g += 0.022 * 0.90 * vec2(-0.45, 0.89) * cos(dot(vec2(-0.45, 0.89), p) * 0.90 + t * 1.15);
  g += 0.016 * 1.70 * vec2(0.97, -0.24) * cos(dot(vec2(0.97, -0.24), p) * 1.70 + t * 1.6);
  g += 0.010 * 2.90 * vec2(0.20, 0.98) * cos(dot(vec2(0.20, 0.98), p) * 2.90 + t * 2.2);
  // Wind ripples (noise-based, fades with distance to avoid shimmer aliasing)
  if (detail > 0.01) {
    vec2 q = p * 3.2 + vec2(t * 0.35, t * 0.22);
    float e = 0.06;
    float n0 = gfNoise(q);
    g += detail * 0.06 * vec2(gfNoise(q + vec2(e, 0.0)) - n0, gfNoise(q + vec2(0.0, e)) - n0) / e * 0.18;
    vec2 q2 = p * 7.5 - vec2(t * 0.5, t * 0.1);
    float m0 = gfNoise(q2);
    g += detail * 0.035 * vec2(gfNoise(q2 + vec2(e, 0.0)) - m0, gfNoise(q2 + vec2(0.0, e)) - m0) / e * 0.12;
  }
  return g;
}

void main() {
  vec2 p = vWorld.xz;
  vec3 toCam = cameraPosition - vWorld;
  float dist = length(toCam);
  vec3 V = toCam / dist;
  float detail = clamp(1.0 - dist / 70.0, 0.0, 1.0) * uDetail;

  vec2 g = waveGrad(p, uTime, detail) * mix(1.0, 0.35, smoothstep(20.0, 140.0, dist));

  // Ring ripples (rises, lure landings, splashes)
  float ringLight = 0.0;
  for (int i = 0; i < 10; i++) {
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if (age > 0.0 && age < 3.2) {
      vec2 d = p - r.xy;
      float rr = length(d) + 1e-4;
      float front = age * (1.3 + r.w * 0.4);
      float x = rr - front;
      float band = exp(-x * x * 5.0);
      float fade = (1.0 - age / 3.2);
      fade *= fade;
      g += (d / rr) * sin(x * 13.0) * band * fade * r.w * 0.28;
      ringLight += band * fade * r.w * 0.07;
    }
  }

  vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
  float cosT = clamp(dot(N, V), 0.0, 1.0);
  float F = 0.02 + 0.98 * pow(1.0 - cosT, 5.0);
  F = clamp(F * u_waterReflect, 0.0, 0.97);

  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  vec3 refl = gfSkyBase(R);

  // Sun / moon glints. Broader at night, so the moon lays a shimmering path.
  float rl = max(dot(R, u_sunDir), 0.0);
  float shin = mix(220.0, 70.0, u_night);
  // Sparkly glints rather than a blown-out blob (bloom picks up the brightest crests).
  float spec = pow(rl, shin) * 1.4 + pow(rl, shin * 6.0) * 5.0 * (0.4 + 0.6 * detail);
  spec *= u_waterSpec * (u_sunDisc + u_moonDisc * 0.9) * smoothstep(-0.02, 0.06, u_sunDir.y);
  vec3 specCol = mix(u_lightColor, vec3(0.85, 0.9, 1.0), u_night) * spec;

  // Lantern: warm pool + reflection near the dock
  vec3 lanternCol = vec3(1.0, 0.68, 0.32);
  vec3 toL = uLanternPos - vWorld;
  float dl = length(toL);
  float lr = max(dot(R, toL / dl), 0.0);
  vec3 lantern = lanternCol * u_lantern * (pow(lr, 90.0) * 2.5 + exp(-dl * dl / 10.0) * 0.12);

  // Discoverability cues above section fish
  vec3 cueCol = mix(vec3(1.0, 0.9, 0.62), vec3(0.62, 0.92, 1.0), u_night);
  float cue = 0.0;
  for (int i = 0; i < 5; i++) {
    vec4 c = uCues[i];
    if (c.z > 0.001) {
      float rr = length(p - c.xy);
      float pulse = 0.5 + 0.5 * sin(uTime * 2.0 + float(i) * 1.7);
      float rad = c.w * (0.8 + 0.25 * pulse);
      float x = rr - rad;
      float ring = exp(-x * x * 26.0);
      float disc = exp(-rr * rr / (c.w * c.w)) * 0.35;
      cue += (ring * (0.55 + 0.45 * pulse) + disc) * c.z;
    }
  }

  // Body colour (scattering) and opacity: clear near the dock, opaque far away
  float lightLevel = clamp(u_hemiIntensity * 0.5 + u_lightIntensity * 0.16, 0.12, 1.1);
  vec3 body = mix(u_waterShallow, u_waterDeep, smoothstep(6.0, 40.0, dist)) * lightLevel;
  // Clear near the dock, fully opaque by ~60 m so nothing beyond the lakebed can show through.
  float bodyA = mix(0.05, 1.0, smoothstep(14.0, 62.0, dist));

  float A = 1.0 - (1.0 - bodyA) * (1.0 - F);
  vec3 premul = body * bodyA * (1.0 - F) + refl * F + specCol + lantern
              + cueCol * cue * u_cue * 0.32 + vec3(ringLight) * lightLevel;
  A = clamp(A + cue * u_cue * 0.08, 0.0, 1.0);

  // Fog over the far lake (applied to unpremultiplied colour)
  vec3 col = premul / max(A, 0.001);
  #if defined(USE_FOG) && defined(FOG_EXP2)
    float fogF = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
    col = mix(col, fogColor, fogF);
    A = mix(A, 1.0, fogF);
  #endif

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * A, A);
}`;

export function Water({ detail = 1 }: { detail?: number }) {
  const material = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        ...envUniforms(),
        uDetail: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      fog: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    return m;
  }, []);
  material.uniforms.uDetail.value = detail;

  return (
    <mesh material={material} rotation-x={-Math.PI / 2} renderOrder={5} name="water">
      <planeGeometry args={[900, 900, 1, 1]} />
    </mesh>
  );
}
