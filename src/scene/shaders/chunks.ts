/** Shared GLSL chunks (noise, sky gradient, underwater absorption, caustics). */

export const NOISE = /* glsl */ `
float gfHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
vec2 gfHash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float gfNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(gfHash(i), gfHash(i + vec2(1.0, 0.0)), u.x),
             mix(gfHash(i + vec2(0.0, 1.0)), gfHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float gfFbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * gfNoise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}
`;

export const SKY_UNIFORMS = /* glsl */ `
uniform vec3 u_skyZenith;
uniform vec3 u_skyHorizon;
uniform vec3 u_skyGlow;
uniform vec3 u_sunDir;
uniform float u_sunDisc;
uniform float u_moonDisc;
`;

/** Base sky gradient + sun/moon halo; shared by the sky dome and water reflections. */
export const SKY_BASE = /* glsl */ `
vec3 gfSkyBase(vec3 dir) {
  float h = dir.y;
  vec3 col = mix(u_skyHorizon, u_skyZenith, pow(smoothstep(-0.03, 0.65, h), 0.75));
  float sd = max(dot(dir, u_sunDir), 0.0);
  float glowAmt = u_sunDisc + u_moonDisc * 0.35;
  col += u_skyGlow * (pow(sd, 6.0) * 0.28 + pow(sd, 48.0) * 0.45) * glowAmt;
  // slightly darker band just below the horizon
  col = mix(col, u_skyHorizon * 0.8, smoothstep(0.0, -0.2, h));
  return col;
}
`;

export const UNDERWATER_UNIFORMS = /* glsl */ `
uniform vec3 u_waterShallow;
uniform vec3 u_waterDeep;
uniform float u_waterAbsorb;
uniform float u_underwaterLift;
uniform float u_hemiIntensity;
uniform float u_lightIntensity;
uniform vec3 u_lightColor;
uniform float uTime;
`;

/** Depth- and path-based colour absorption for anything below y = 0. */
export const UNDERWATER_FN = /* glsl */ `
float gfLightLevel() { return clamp(u_hemiIntensity * 0.5 + u_lightIntensity * 0.16, 0.12, 1.1); }
vec3 gfUnderwater(vec3 col, vec3 wpos, float clarity) {
  float depth = max(-wpos.y, 0.0);
  if (depth <= 0.0) return col;
  float camY = max(cameraPosition.y, 0.05);
  float dist = length(cameraPosition - wpos);
  float path = dist * clamp(depth / (depth + camY), 0.0, 1.0);
  float a = 1.0 - exp(-(path * 0.55 + depth * 0.9) * u_waterAbsorb * (1.0 - clarity * 0.55));
  vec3 tint = mix(vec3(1.0), u_waterShallow * 1.9, (0.45 - clarity * 0.3) * smoothstep(0.0, 1.2, depth));
  vec3 wc = mix(u_waterShallow, u_waterDeep, smoothstep(0.5, 6.0, depth)) * gfLightLevel();
  col = mix(col * tint, wc, a);
  col += u_waterShallow * u_underwaterLift * (1.0 - a) * 0.6;
  return col;
}
`;

/** Animated cellular caustics. */
export const CAUSTICS_FN = /* glsl */ `
float gfVoroEdge(vec2 x, float t) {
  vec2 n = floor(x), f = fract(x);
  float md = 8.0, md2 = 8.0;
  for (int j = -1; j <= 1; j++)
  for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j));
    vec2 o = gfHash2(n + g);
    o = 0.5 + 0.5 * sin(t + 6.2831 * o);
    vec2 r = g + o - f;
    float d = dot(r, r);
    if (d < md) { md2 = md; md = d; } else if (d < md2) { md2 = d; }
  }
  return sqrt(md2) - sqrt(md);
}
float gfCaustics(vec2 p, float t) {
  float a = gfVoroEdge(p * 0.9, t * 0.9);
  float b = gfVoroEdge(p * 1.25 + vec2(3.1, 1.7), t * 1.15 + 1.3);
  return smoothstep(0.16, 0.0, a) * 0.55 + smoothstep(0.14, 0.0, b) * 0.45;
}
`;
