/**
 * Optional GLB asset pipeline.
 *
 * Models are opt-in through /public/models/manifest.json so a missing file never causes a
 * network 404 (or a console error). Drop a GLB in /public/models, list it in the manifest,
 * and it replaces the procedural fallback. Draco, Meshopt and KTX2 compression are supported.
 */
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { Species } from '../content/sections';

export interface ModelManifest {
  fisherman?: string | null;
  fish?: Partial<Record<Species, string>>;
}

const BASE = import.meta.env.BASE_URL;
let manifestPromise: Promise<ModelManifest> | null = null;

export function loadManifest(): Promise<ModelManifest> {
  manifestPromise ??= fetch(`${BASE}models/manifest.json`)
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  return manifestPromise;
}

let loader: GLTFLoader | null = null;
function getLoader(renderer?: THREE.WebGLRenderer) {
  if (loader) return loader;
  loader = new GLTFLoader();
  const draco = new DRACOLoader();
  draco.setDecoderPath(`${BASE}draco/`);
  loader.setDRACOLoader(draco);
  loader.setMeshoptDecoder(MeshoptDecoder);
  if (renderer) {
    const ktx2 = new KTX2Loader().setTranscoderPath(`${BASE}basis/`).detectSupport(renderer);
    loader.setKTX2Loader(ktx2);
  }
  return loader;
}

/** Loads a GLB if it exists and really is a glTF binary; resolves null otherwise. */
export async function loadGLB(path: string, renderer?: THREE.WebGLRenderer): Promise<GLTF | null> {
  try {
    const res = await fetch(`${BASE}models/${path}`);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const magic = new TextDecoder().decode(new Uint8Array(buf, 0, 4));
    if (magic !== 'glTF') return null;
    return await new Promise<GLTF | null>((resolve) => getLoader(renderer).parse(buf, `${BASE}models/`, resolve, () => resolve(null)));
  } catch {
    return null;
  }
}

/**
 * Normalizes a fish GLB to the procedural convention (length 1 along X, snout at +X, centred)
 * and returns its first mesh geometry + material, ready for instancing.
 */
export function normalizeFishGLB(gltf: GLTF): { geometry: THREE.BufferGeometry; material: THREE.Material } | null {
  let mesh: THREE.Mesh | null = null;
  gltf.scene.traverse((o) => {
    if (!mesh && (o as THREE.Mesh).isMesh) mesh = o as THREE.Mesh;
  });
  if (!mesh) return null;
  const m = mesh as THREE.Mesh;
  m.updateWorldMatrix(true, false);
  const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const size = bb.getSize(new THREE.Vector3());
  if (size.z > size.x) g.rotateY(Math.PI / 2);
  g.computeBoundingBox();
  const c = g.boundingBox!.getCenter(new THREE.Vector3());
  g.translate(-c.x, -c.y, -c.z);
  const len = g.boundingBox!.getSize(new THREE.Vector3()).x || 1;
  g.scale(1 / len, 1 / len, 1 / len);
  if (!g.attributes.aFin) g.setAttribute('aFin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  if (!g.attributes.normal) g.computeVertexNormals();
  g.clearGroups();
  const mat = Array.isArray(m.material) ? m.material[0] : m.material;
  return { geometry: g, material: mat };
}
