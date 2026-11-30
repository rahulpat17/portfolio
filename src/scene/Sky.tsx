import { useMemo } from 'react';
import * as THREE from 'three';
import { envUniforms } from './env/environment';
import { NOISE, SKY_BASE, SKY_UNIFORMS } from './shaders/chunks';

const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww; // always at the far plane
}`;

const frag = /* glsl */ `
varying vec3 vDir;
uniform float uTime;
uniform float u_stars;
uniform float u_aurora;
uniform float u_clouds;
uniform vec3 u_cloudColor;
uniform vec3 u_lightColor;
uniform vec3 uMoonDir;
${SKY_UNIFORMS}
${NOISE}
${SKY_BASE}

void main() {
  vec3 dir = normalize(vDir);
  vec3 col = gfSkyBase(dir);
  float h = dir.y;

  // Sun / moon discs (the preset light direction doubles as the moon at night)
  float sd = dot(dir, u_sunDir);
  col += u_skyGlow * smoothstep(0.99935, 0.99965, sd) * 9.0 * u_sunDisc;
  float md = smoothstep(0.99905, 0.99935, sd);
  if (md > 0.0) {
    vec2 mp = (dir.xy - u_sunDir.xy) * 40.0;
    float craters = gfNoise(mp * 3.0 + 4.0) * 0.25 + gfNoise(mp * 7.0) * 0.12;
    col += vec3(0.93, 0.95, 1.0) * md * (2.6 - craters * 2.0) * u_moonDisc;
  }

  // Stars
  if (u_stars > 0.001 && h > 0.0) {
    vec3 p = dir * 260.0;
    vec3 cell = floor(p);
    float n = fract(sin(dot(cell, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
    if (n > 0.9975) {
      vec3 f = fract(p) - 0.5;
      float d = length(f);
      float tw = 0.65 + 0.35 * sin(uTime * (1.5 + n * 4.0) + n * 80.0);
      col += vec3(0.9, 0.95, 1.0) * smoothstep(0.32, 0.0, d) * tw * u_stars * smoothstep(0.0, 0.18, h) * 1.6;
    }
  }

  // Aurora borealis: faint curtains over the far (north) shore
  if (u_aurora > 0.001 && h > 0.04 && dir.z < 0.0) {
    float a = 0.0;
    vec2 uv = dir.xz / (h + 0.25);
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float band = sin(uv.x * 1.1 + fi * 1.9 + uTime * 0.04 + gfNoise(uv * 0.7 + fi * 3.0 + uTime * 0.02) * 2.6);
      float mask = smoothstep(0.06, 0.22, h) * smoothstep(0.62, 0.28, h);
      a += exp(-pow(band * 2.2, 2.0)) * mask * (0.45 + 0.55 * gfNoise(vec2(uv.x * 4.0 + uTime * 0.15, fi * 7.0)));
    }
    vec3 ac = mix(vec3(0.15, 1.0, 0.55), vec3(0.55, 0.35, 1.0), smoothstep(0.18, 0.5, h));
    col += ac * a * 0.2 * u_aurora * smoothstep(0.0, -0.4, dir.z);
  }

  // Clouds (puffy by day, lit by the low sun at dusk)
  if (u_clouds > 0.001 && h > 0.0) {
    vec2 cuv = dir.xz / (h + 0.12) * 0.9 + vec2(uTime * 0.004, uTime * 0.002);
    float c = gfFbm(cuv * 1.3);
    c = smoothstep(0.52, 0.78, c) * smoothstep(0.0, 0.12, h) * u_clouds;
    float lit = 0.75 + 0.25 * max(dot(dir, u_sunDir), 0.0);
    col = mix(col, u_cloudColor * lit, c * 0.85);
  }

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        uniforms: envUniforms(),
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
    [],
  );
  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[900, 48, 24]} />
    </mesh>
  );
}
