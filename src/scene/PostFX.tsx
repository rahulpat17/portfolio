/** Subtle post-processing: bloom, vignette, and depth of field only during the hero lift. */
import { useFrame } from '@react-three/fiber';
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from '@react-three/postprocessing';
import { ToneMappingMode, type BloomEffect, type DepthOfFieldEffect } from 'postprocessing';
import { useRef } from 'react';
import { MAX_DT } from '../state/clock';
import { useStore } from '../state/store';
import { U } from './env/environment';
import { refs } from './sceneRefs';

export function PostFX({ dof }: { dof: boolean }) {
  // The r3f wrapper types its ref as the effect class; the instance is what we get at runtime.
  const bloom = useRef<BloomEffect | null>(null);
  const depth = useRef<DepthOfFieldEffect>(null);
  const blur = useRef(0);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, MAX_DT);
    if (bloom.current) bloom.current.intensity = (U.bloom.value as number) * 0.9;
    if (depth.current) {
      const s = useStore.getState();
      const hero = (s.machine.state === 'landed' || s.machine.state === 'panelOpen') && !s.reducedMotion;
      blur.current += ((hero ? 2.4 : 0) - blur.current) * Math.min(1, dt * 3);
      depth.current.bokehScale = blur.current;
      depth.current.target = refs.hold;
    }
  });

  return (
    <EffectComposer multisampling={4} enableNormalPass={false}>
      <Bloom ref={bloom as never} mipmapBlur luminanceThreshold={0.9} luminanceSmoothing={0.2} intensity={0.3} radius={0.7} />
      {dof ? <DepthOfField ref={depth as never} focusDistance={0.02} focalLength={0.05} bokehScale={0} height={480} /> : <></>}
      <Vignette offset={0.32} darkness={0.42} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
