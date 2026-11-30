/**
 * Extends three.js standard materials (keeping PBR lighting + shadows) with:
 *  - underwater colour absorption (anything below y = 0)
 *  - optional lakebed caustics
 *  - optional fish swim deformation (travelling sine wave + fin flutter)
 *  - optional hover rim light / eye glow
 *  - optional plant sway
 */
import * as THREE from 'three';
import { envUniforms } from '../env/environment';
import { CAUSTICS_FN, NOISE, UNDERWATER_FN, UNDERWATER_UNIFORMS } from './chunks';

export interface PatchOptions {
  underwater?: boolean;
  caustics?: boolean;
  swim?: boolean;
  rim?: boolean;
  eyeGlow?: boolean;
  sway?: number;
}

export interface PatchedUniforms {
  uHover: { value: number };
  uRimColor: { value: THREE.Color };
  uSwimPhase: { value: number };
  uSwimAmp: { value: number };
  uSwimFreq: { value: number };
  uSwimBend: { value: number };
  uEyeGlow: { value: number };
}

export function makeFishUniforms(): PatchedUniforms {
  return {
    uHover: { value: 0 },
    uRimColor: { value: new THREE.Color('#ffe7b0') },
    uSwimPhase: { value: Math.random() * 6.28 },
    uSwimAmp: { value: 0.05 },
    uSwimFreq: { value: 6 },
    uSwimBend: { value: 0 },
    uEyeGlow: { value: 0 },
  };
}

export function patchMaterial<T extends THREE.MeshStandardMaterial>(
  mat: T,
  opts: PatchOptions,
  local?: Partial<PatchedUniforms>,
): T {
  const { underwater = true, caustics = false, swim = false, rim = false, eyeGlow = false, sway = 0 } = opts;
  const key = `gf:${+underwater}${+caustics}${+swim}${+rim}${+eyeGlow}${sway}`;
  mat.customProgramCacheKey = () => key;

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, envUniforms(), local ?? {});

    let vHead = `varying vec3 vGfWorld;\nuniform float uTime;\n`;
    if (swim) {
      vHead += `
        uniform float uSwimPhase; uniform float uSwimAmp; uniform float uSwimFreq; uniform float uSwimBend;
        attribute float aFin;
        #ifdef USE_INSTANCING
          attribute vec4 aSwim;
        #endif
      `;
    }
    shader.vertexShader = vHead + shader.vertexShader;

    if (swim) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <beginnormal_vertex>',
        /* glsl */ `
        #include <beginnormal_vertex>
        #ifdef USE_INSTANCING
          float gfPh = aSwim.x; float gfAmp = aSwim.y; float gfFreq = aSwim.z; float gfBend = aSwim.w;
        #else
          float gfPh = uSwimPhase; float gfAmp = uSwimAmp; float gfFreq = uSwimFreq; float gfBend = uSwimBend;
        #endif
        float gfAlong = clamp(0.5 - position.x, 0.0, 1.0);
        float gfEnv = 0.1 + 0.9 * smoothstep(0.12, 1.0, gfAlong);
        gfEnv *= gfEnv;
        // gfPh is the CPU-integrated swim phase (so speed changes never jump); gfFreq is unused here.
        float gfW = gfAlong * 5.5 - gfPh + gfFreq * 0.0;
        float gfLat = sin(gfW) * gfEnv * gfAmp + gfBend * gfAlong * gfAlong;
        float gfSlope = cos(gfW) * 5.5 * gfEnv * gfAmp + 2.0 * gfBend * gfAlong;
        float gfAng = atan(gfSlope);
        float gfC = cos(gfAng), gfS = sin(gfAng);
        objectNormal = vec3(gfC * objectNormal.x - gfS * objectNormal.z, objectNormal.y, gfS * objectNormal.x + gfC * objectNormal.z);
        `,
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        transformed.z += gfLat;
        float gfFl = sin(gfPh * 1.7 + uTime * 3.0 + position.x * 12.0);
        if (aFin > 0.0) transformed.z += aFin * gfFl * 0.035;
        else if (aFin < 0.0) transformed.y += -aFin * gfFl * 0.03;
        `,
      );
    }

    if (sway > 0) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        {
          vec2 gfBase = vec2(0.0);
          #ifdef USE_INSTANCING
            gfBase = instanceMatrix[3].xz;
          #endif
          float h = max(position.y, 0.0);
          float s = sin(uTime * 1.1 + gfBase.x * 0.7 + gfBase.y * 0.5) + 0.4 * sin(uTime * 2.3 + gfBase.x);
          transformed.x += s * h * h * ${sway.toFixed(3)};
          transformed.z += cos(uTime * 0.9 + gfBase.y) * h * h * ${(sway * 0.6).toFixed(3)};
        }
        `,
      );
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      /* glsl */ `
      #include <project_vertex>
      {
        vec4 gfW4 = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          gfW4 = instanceMatrix * gfW4;
        #endif
        vGfWorld = (modelMatrix * gfW4).xyz;
      }
      `,
    );

    let fHead = `varying vec3 vGfWorld;\n${UNDERWATER_UNIFORMS}\n${NOISE}\n${UNDERWATER_FN}\n`;
    if (caustics) fHead += CAUSTICS_FN;
    if (rim || eyeGlow) fHead += `uniform float uHover; uniform vec3 uRimColor; uniform float uEyeGlow; uniform float u_night;\n`;
    shader.fragmentShader = fHead + shader.fragmentShader;

    let post = '';
    if (caustics) {
      post += /* glsl */ `
      if (vGfWorld.y < 0.0) {
        float cd = -vGfWorld.y;
        float c = gfCaustics(vGfWorld.xz * 0.55, uTime * 0.8);
        float fade = smoothstep(0.0, 0.4, cd) * exp(-cd * 0.12);
        gl_FragColor.rgb += diffuseColor.rgb * c * u_lightColor * u_lightIntensity * 0.32 * fade;
      }`;
    }
    // Fish get a little self-fill (more at night) so they stay readable in every light.
    if (swim) post += `
if (vGfWorld.y < 0.0) gl_FragColor.rgb += diffuseColor.rgb * (0.06 + u_underwaterLift * 1.6);
`;
    // Fish get extra clarity so they stay readable through the water.
    if (underwater) post += `\ngl_FragColor.rgb = gfUnderwater(gl_FragColor.rgb, vGfWorld, ${swim ? '1.0' : '0.0'});\n`;
    if (rim) {
      post += /* glsl */ `
      {
        float ndv = abs(dot(normalize(normal), normalize(vViewPosition)));
        float r = pow(1.0 - ndv, 2.2);
        gl_FragColor.rgb += uRimColor * (r * 1.4 + 0.12) * uHover;
      }`;
    }
    if (eyeGlow) {
      post += /* glsl */ `
      {
        float ndv = abs(dot(normalize(normal), normalize(vViewPosition)));
        gl_FragColor.rgb += vec3(1.0, 0.92, 0.62) * pow(ndv, 3.0) * (0.35 + 1.6 * u_night) * uEyeGlow;
      }`;
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `#include <opaque_fragment>\n${post}`,
    );
  };
  mat.needsUpdate = true;
  return mat;
}
