/** The 3D lake. Lazy-loaded so the UI shell, Quick View and the loader stay light. */
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useState } from 'react';
import * as THREE from 'three';
import { useStore, type Quality } from '../state/store';
import { Ambience } from './Ambience';
import { Dock } from './Dock';
import { CatchFX, Splashes } from './Effects';
import { FishSchool } from './fish/FishSchool';
import { Fisherman } from './fisherman/Fisherman';
import { RodAndLine } from './fisherman/RodAndLine';
import { Lake } from './Lake';
import { CAMERA } from './layout';
import { PostFX } from './PostFX';
import { CameraRig, EnvironmentController, SceneReady } from './SceneControllers';
import { Shoreline } from './Shoreline';
import { Sky } from './Sky';
import { Vegetation } from './Vegetation';
import { Water } from './Water';

const isMobile = () => typeof window !== 'undefined' && (window.innerWidth < 768 || matchMedia('(pointer: coarse)').matches);

/** While a panel is open the scene is blurred behind it: render at ~15 fps to save power. */
function Throttle() {
  const invalidate = useThree((s) => s.invalidate);
  const setFrameloop = useThree((s) => s.setFrameloop);
  const panelOpen = useStore((s) => s.machine.state === 'panelOpen');
  useEffect(() => {
    if (!panelOpen) {
      setFrameloop('always');
      return;
    }
    setFrameloop('demand');
    const id = window.setInterval(() => invalidate(), 66);
    return () => window.clearInterval(id);
  }, [panelOpen, invalidate, setFrameloop]);
  return null;
}

const DOWN: Record<Quality, Quality> = { high: 'medium', medium: 'low', low: 'low' };
const UP: Record<Quality, Quality> = { high: 'high', medium: 'high', low: 'medium' };

export default function Scene({ onProgress }: { onProgress: (p: number) => void }) {
  const [mobile] = useState(isMobile);
  const [coarse] = useState(() => typeof window !== 'undefined' && matchMedia('(pointer: coarse)').matches);
  const quality = useStore((s) => s.quality);
  const setQuality = useStore((s) => s.setQuality);
  const maxDpr = mobile ? 1.5 : 2;
  const dpr = quality === 'high' ? maxDpr : quality === 'medium' ? Math.min(1.25, maxDpr) : 1;
  const lowFish = mobile || quality === 'low';

  useEffect(() => {
    if (mobile && useStore.getState().quality === 'high') setQuality('medium');
  }, [mobile, setQuality]);

  const progress = useCallback((p: number) => onProgress(p), [onProgress]);
  // Render nothing until shaders are compiled (in parallel where supported), so the loader never freezes.
  const [compiled, setCompiled] = useState(false);
  const onCompiled = useCallback(() => setCompiled(true), []);

  return (
    <Canvas
      shadows={quality !== 'low' ? { type: THREE.PCFSoftShadowMap } : false}
      dpr={[1, dpr]}
      camera={{ fov: CAMERA.landscape.fov, near: 0.3, far: 1500, position: CAMERA.landscape.pos.toArray() }}
      gl={{ antialias: quality === 'low', powerPreference: 'high-performance', stencil: false }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.outputColorSpace = THREE.SRGBColorSpace;
      }}
      frameloop={compiled ? 'always' : 'never'}
      aria-hidden="true"
      tabIndex={-1}
      data-testid="scene-canvas"
    >
      <PerformanceMonitor
        flipflops={3}
        onDecline={() => setQuality(DOWN[useStore.getState().quality])}
        onIncline={() => !mobile && setQuality(UP[useStore.getState().quality])}
        onFallback={() => setQuality('low')}
      />
      <AdaptiveDpr />
      {compiled && <Throttle />}
      <EnvironmentController shadowSize={quality === 'high' ? 2048 : quality === 'medium' ? 1024 : 0} />
      <CameraRig />
      <Sky />
      <Water detail={quality === 'low' ? 0 : 1} />
      <Lake weeds={quality === 'low' ? 90 : 220} />
      <Shoreline treeScale={quality === 'low' ? 0.5 : 1} />
      <Dock />
      <Vegetation cattails={quality === 'low' ? 40 : 80} />
      <Fisherman />
      <RodAndLine />
      <FishSchool mobile={lowFish} coarse={coarse} />
      <Splashes />
      <CatchFX />
      <Ambience quality={quality} />
      {quality !== 'low' && <PostFX dof={quality === 'high' && !mobile} />}
      <SceneReady onProgress={progress} onCompiled={onCompiled} />
    </Canvas>
  );
}
