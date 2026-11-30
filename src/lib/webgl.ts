/** True when WebGL is usable and the device isn't obviously too weak for the 3D scene. */
export function canRunScene(): boolean {
  if (typeof window === 'undefined') return false;
  if (new URLSearchParams(location.search).has('lite')) return false;
  try {
    const c = document.createElement('canvas');
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    if (mem !== undefined && mem < 2) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
