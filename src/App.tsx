import { Component, lazy, Suspense, useCallback, useEffect, useState, type ReactNode } from 'react';
import { SECTIONS, sectionFishId } from './content/sections';
import { canRunScene } from './lib/webgl';
import { sceneBridge } from './lib/sceneBridge';
import { clock } from './state/clock';
import { handleInitialRoute, startRouter } from './state/router';
import { useStore } from './state/store';
import { A11yFishLayer, CatchLog, Controls, Header, HoverLabel, Onboarding, SkipHint, TackleBox, Toasts } from './ui/Hud';
import { Loader } from './ui/Loader';
import { Panel } from './ui/Panel';

const Scene = lazy(() => import('./scene/Scene'));
const QuickView = lazy(() => import('./ui/QuickView').then((m) => ({ default: m.QuickView })));

class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function useGlobalEffects() {
  const tod = useStore((s) => s.timeOfDay);
  const sound = useStore((s) => s.sound);
  const ready = useStore((s) => s.sceneReady);

  useEffect(() => {
    document.documentElement.dataset.tod = tod;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', tod === 'day' ? '#9cc7e2' : tod === 'dusk' ? '#c98f87' : '#0b1220');
  }, [tod]);

  useEffect(() => {
    clock.start();
    startRouter();
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => useStore.getState().setReducedMotion(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    if (ready) handleInitialRoute();
  }, [ready]);

  useEffect(() => {
    let cancelled = false;
    if (sound) void import('./audio/audio').then((m) => !cancelled && m.enableAudio());
    else void import('./audio/audio').then((m) => m.disableAudio());
    return () => {
      cancelled = true;
    };
  }, [sound]);

  // Test hook for end-to-end tests (automation or dev server only).
  useEffect(() => {
    if (!navigator.webdriver && !import.meta.env.DEV) return;
    (window as unknown as Record<string, unknown>).__gf = {
      state: () => useStore.getState().machine.state,
      fishScreen: (section: string) => sceneBridge.fishScreen(sectionFishId(section as (typeof SECTIONS)[number]['id'])),
      ambientIds: () => sceneBridge.fishIds().filter((k) => k.startsWith('ambient:')),
      ambientScreen: (id: string) => sceneBridge.fishScreen(id),
    };
  }, []);
}

export default function App() {
  const [webgl, setWebgl] = useState(canRunScene);
  const setProgress = useStore((s) => s.setLoadProgress);
  useGlobalEffects();

  useEffect(() => {
    useStore.getState().setWebgl(webgl);
    if (!webgl) {
      document.body.classList.add('scroll');
      useStore.getState().setSceneReady();
      return;
    }
    setProgress(0.08);
    void document.fonts?.ready.then(() => setProgress(0.2));
    void import('./scene/Scene').then(() => setProgress(0.55));
  }, [webgl, setProgress]);

  const onProgress = useCallback((p: number) => setProgress(p), [setProgress]);
  const onSceneError = useCallback(() => setWebgl(false), []);

  if (!webgl) {
    return (
      <Suspense fallback={null}>
        <QuickView embedded />
      </Suspense>
    );
  }

  return (
    <>
      <main className="fixed inset-0" aria-label="Interactive lake scene">
        <SceneBoundary onError={onSceneError}>
          <Suspense fallback={null}>
            <Scene onProgress={onProgress} />
          </Suspense>
        </SceneBoundary>
      </main>
      <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between gap-3 p-3 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Header />
          <Controls />
        </div>
        <div className="flex items-end justify-between gap-3">
          <TackleBox />
          <div className="absolute bottom-3 left-1/2 hidden -translate-x-1/2 sm:block sm:bottom-5">
            <CatchLog />
          </div>
          <div className="sm:hidden">
            <CatchLog />
          </div>
        </div>
      </div>
      <A11yFishLayer />
      <HoverLabel />
      <Onboarding />
      <SkipHint />
      <Toasts />
      <Panel />
      <Loader />
    </>
  );
}
