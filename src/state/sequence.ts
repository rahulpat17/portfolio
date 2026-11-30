/**
 * Orchestrates the catch sequence on top of the pure state machine.
 * Each step awaits a cancellable clock timer; skipping or closing aborts pending steps.
 */
import { AMBIENT_NAMES, FISH_FACTS, SECTIONS, type AmbientSpecies } from '../content/sections';
import type { SectionId } from '../content/portfolio';
import { AbortError, clock } from './clock';
import { SKIPPABLE, type CatchTarget } from './fishingMachine';
import { useStore } from './store';

export const SECTION_TIMING = { targeting: 0.25, casting: 0.9, hooked: 0.4, reeling: 1.4, landed: 0.5 };
export const AMBIENT_TIMING = { targeting: 0.15, casting: 0.6, hooked: 0.3, reeling: 0.8, landed: 0.9 };
export const REPEAT_SCALE = 0.43;
export const RELEASE_TIME = { section: 1.3, ambient: 1.0, reduced: 0.2 };

let controller: AbortController | null = null;
const factIndex: Partial<Record<AmbientSpecies, number>> = {};

export function timingsFor(target: CatchTarget, repeat: boolean) {
  if (target.kind === 'ambient') return AMBIENT_TIMING;
  if (!repeat) return SECTION_TIMING;
  const t = { ...SECTION_TIMING };
  for (const k of Object.keys(t) as (keyof typeof t)[]) t[k] *= REPEAT_SCALE;
  return t;
}

function newController() {
  controller?.abort();
  controller = new AbortController();
  return controller.signal;
}

function recordSectionCatch(section: SectionId | undefined, fishId: string) {
  const s = useStore.getState();
  if (section) s.markCaught(section);
  if (!s.caughtThisSession.includes(fishId)) useStore.setState({ caughtThisSession: [...s.caughtThisSession, fishId] });
}

function ambientToast(fishId: string) {
  // ambient fish ids look like "ambient:<species>:<n>"
  const species = fishId.split(':')[1] as AmbientSpecies;
  const facts = FISH_FACTS[species];
  if (!facts) return;
  const i = factIndex[species] ?? 0;
  factIndex[species] = (i + 1) % facts.length;
  useStore.getState().pushToast({ title: `${AMBIENT_NAMES[species]} · caught & released`, body: facts[i] });
}

function maybeLimitToast() {
  const s = useStore.getState();
  if (s.limitToastShown || s.caught.length < SECTIONS.length) return;
  s.setLimitToastShown();
  s.pushToast({
    title: 'Daily limit reached. Thanks for exploring!',
    body: 'You’ve landed every species on the lake.',
    duration: 0,
    actions: [
      { label: 'Download resume', href: `${import.meta.env.BASE_URL}resume.pdf`, download: true },
      { label: 'Get in touch', section: 'contact' },
    ],
  });
}

/** Start a catch. Returns false if ignored (not idle). */
export function startCatch(target: CatchTarget): boolean {
  const store = useStore.getState();
  const repeat = store.caughtThisSession.includes(target.fishId);
  const t = timingsFor(target, repeat);
  if (!store.dispatch({ type: 'SELECT', target }, t.targeting)) return false;
  store.setOnboarded();

  if (store.reducedMotion) {
    // Reduced motion: no cast or reel; fade straight to the result.
    skipCatch();
    return true;
  }

  const signal = newController();
  void (async () => {
    try {
      const d = useStore.getState().dispatch;
      await clock.wait(t.targeting, signal);
      d({ type: 'CAST' }, t.casting);
      await clock.wait(t.casting, signal);
      d({ type: 'HOOK' }, t.hooked);
      await clock.wait(t.hooked, signal);
      d({ type: 'REEL' }, t.reeling);
      await clock.wait(t.reeling, signal);
      d({ type: 'LAND' }, t.landed);
      if (target.kind === 'section') {
        recordSectionCatch(target.section, target.fishId);
        await clock.wait(t.landed, signal);
        d({ type: 'OPEN_PANEL' });
      } else {
        ambientToast(target.fishId);
        await clock.wait(t.landed, signal);
        d({ type: 'RELEASE' }, RELEASE_TIME.ambient);
        await clock.wait(RELEASE_TIME.ambient, signal);
        d({ type: 'RELEASED' });
      }
    } catch (e) {
      if (!(e instanceof AbortError)) throw e;
    }
  })();
  return true;
}

/** Skip the running animation straight to its result. */
export function skipCatch(): boolean {
  const store = useStore.getState();
  const { state, target } = store.machine;
  if (!SKIPPABLE.has(state) || !target) return false;
  const passedLanding = state === 'landed';
  controller?.abort();
  controller = null;
  if (target.kind === 'section') {
    store.dispatch({ type: 'SKIP' });
    recordSectionCatch(target.section, target.fishId);
    return true;
  }
  if (!passedLanding) ambientToast(target.fishId);
  const dur = store.reducedMotion ? RELEASE_TIME.reduced : RELEASE_TIME.ambient * 0.7;
  store.dispatch({ type: 'SKIP' }, dur);
  runRelease(dur);
  return true;
}

function runRelease(duration: number) {
  const signal = newController();
  void (async () => {
    try {
      await clock.wait(duration, signal);
      useStore.getState().dispatch({ type: 'RELEASED' });
      maybeLimitToast();
    } catch (e) {
      if (!(e instanceof AbortError)) throw e;
    }
  })();
}

/** Close the open panel: plays the release animation, then returns to idle. */
export function closePanel(): boolean {
  const store = useStore.getState();
  const dur = store.reducedMotion ? RELEASE_TIME.reduced : RELEASE_TIME.section;
  if (!store.dispatch({ type: 'CLOSE' }, dur)) return false;
  runRelease(dur);
  return true;
}

/** Open a section directly (deep link / back-forward navigation). */
export function openDeepLink(section: SectionId): boolean {
  const store = useStore.getState();
  const fishId = `section:${section}`;
  if (!store.dispatch({ type: 'DEEP_LINK', target: { fishId, kind: 'section', section } })) return false;
  recordSectionCatch(section, fishId);
  return true;
}

/** Test helper. */
export function _resetSequence() {
  controller?.abort();
  controller = null;
}
