import { beforeEach, describe, expect, it } from 'vitest';
import { clock } from './clock';
import { initialContext } from './fishingMachine';
import { parseHash } from './router';
import { AMBIENT_TIMING, closePanel, openDeepLink, REPEAT_SCALE, RELEASE_TIME, SECTION_TIMING, skipCatch, startCatch, _resetSequence } from './sequence';
import { useStore } from './store';

const pike = { fishId: 'section:projects', kind: 'section' as const, section: 'projects' as const };
const bass = { fishId: 'section:experience', kind: 'section' as const, section: 'experience' as const };
const perch = { fishId: 'ambient:yellowPerch:0', kind: 'ambient' as const };

/** Advance the shared clock in small frames and let promise continuations run. */
async function advance(seconds: number) {
  const step = 1 / 60;
  for (let t = 0; t < seconds; t += step) {
    clock.advance(step);
    await Promise.resolve();
    await Promise.resolve();
  }
  await new Promise((r) => setTimeout(r, 0));
}

const state = () => useStore.getState().machine.state;
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

beforeEach(() => {
  _resetSequence();
  clock.reset();
  localStorage.clear();
  useStore.setState({
    machine: initialContext,
    caught: [],
    caughtThisSession: [],
    toasts: [],
    limitToastShown: false,
    reducedMotion: false,
    onboarded: false,
  });
});

describe('catch sequence', () => {
  it('plays every phase in order and opens the panel after ~3.5 s', async () => {
    expect(startCatch(pike)).toBe(true);
    expect(state()).toBe('targeting');
    const seen = new Set<string>();
    const unsub = useStore.subscribe((s) => seen.add(s.machine.state));
    await advance(sum(SECTION_TIMING) - 0.1);
    expect(state()).not.toBe('panelOpen');
    await advance(0.2);
    unsub();
    expect(state()).toBe('panelOpen');
    expect([...seen]).toEqual(['casting', 'hooked', 'reeling', 'landed', 'panelOpen']);
    expect(sum(SECTION_TIMING)).toBeGreaterThan(3.2);
    expect(sum(SECTION_TIMING)).toBeLessThan(3.8);
    expect(useStore.getState().caught).toContain('projects');
  });

  it('ignores rapid double clicks (no double cast)', async () => {
    expect(startCatch(pike)).toBe(true);
    expect(startCatch(pike)).toBe(false);
    expect(startCatch(bass)).toBe(false);
    await advance(0.3);
    expect(startCatch(bass)).toBe(false);
    expect(useStore.getState().machine.target?.fishId).toBe(pike.fishId);
  });

  it('skip cancels pending steps and lands on the panel', async () => {
    startCatch(pike);
    await advance(0.6);
    expect(state()).toBe('casting');
    expect(skipCatch()).toBe(true);
    expect(state()).toBe('panelOpen');
    await advance(5);
    // cancelled timers never fire OPEN/CAST etc. afterwards
    expect(state()).toBe('panelOpen');
    expect(useStore.getState().caught).toContain('projects');
  });

  it('close plays the release then returns to idle', async () => {
    startCatch(pike);
    skipCatch();
    expect(closePanel()).toBe(true);
    expect(state()).toBe('releasing');
    expect(closePanel()).toBe(false); // closing during release is ignored
    await advance(RELEASE_TIME.section + 0.1);
    expect(state()).toBe('idle');
  });

  it('repeat catches of the same fish are compressed to ~1.5 s', async () => {
    startCatch(pike);
    skipCatch();
    closePanel();
    await advance(RELEASE_TIME.section + 0.1);
    startCatch(pike);
    await advance(sum(SECTION_TIMING) * REPEAT_SCALE + 0.1);
    expect(state()).toBe('panelOpen');
    expect(sum(SECTION_TIMING) * REPEAT_SCALE).toBeLessThan(1.7);
  });

  it('ambient catch-and-release never opens a panel and shows a fact toast', async () => {
    startCatch(perch);
    const states = new Set<string>();
    const unsub = useStore.subscribe((s) => states.add(s.machine.state));
    await advance(sum(AMBIENT_TIMING) + RELEASE_TIME.ambient + 0.2);
    unsub();
    expect(states.has('panelOpen')).toBe(false);
    expect(state()).toBe('idle');
    expect(useStore.getState().toasts.some((t) => t.title.includes('Yellow Perch'))).toBe(true);
  });

  it('reduced motion skips the cast and reel', () => {
    useStore.setState({ reducedMotion: true });
    startCatch(pike);
    expect(state()).toBe('panelOpen');
  });

  it('deep-link entry opens the panel directly and counts the catch', () => {
    expect(openDeepLink('resume')).toBe(true);
    expect(state()).toBe('panelOpen');
    expect(useStore.getState().machine.target?.section).toBe('resume');
    expect(useStore.getState().caught).toContain('resume');
    expect(openDeepLink('about')).toBe(false);
  });

  it('a hidden tab pauses the sequence (clamped clock, no teleport)', async () => {
    startCatch(pike);
    // one enormous frame (tab regained focus) only advances MAX_DT
    clock.advance(30);
    await Promise.resolve();
    expect(['targeting', 'casting']).toContain(state());
  });

  it('shows the one-time "daily limit" toast after all five species', async () => {
    for (const s of ['experience', 'projects', 'about', 'contact', 'resume'] as const) {
      openDeepLink(s);
      closePanel();
      await advance(RELEASE_TIME.section + 0.1);
    }
    const toasts = useStore.getState().toasts;
    expect(toasts.filter((t) => t.title.startsWith('Daily limit')).length).toBe(1);
    expect(useStore.getState().limitToastShown).toBe(true);
  });
});

describe('deep link parsing', () => {
  it('accepts the five section hashes only', () => {
    expect(parseHash('#/experience')).toBe('experience');
    expect(parseHash('#/projects/')).toBe('projects');
    expect(parseHash('#/resume')).toBe('resume');
    expect(parseHash('#/nope')).toBeNull();
    expect(parseHash('')).toBeNull();
    expect(parseHash('#projects')).toBeNull();
  });
});
