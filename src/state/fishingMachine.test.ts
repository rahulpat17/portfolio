import { describe, expect, it } from 'vitest';
import { initialContext, transition, type CatchTarget, type MachineContext, type MachineEvent } from './fishingMachine';

const pike: CatchTarget = { fishId: 'section:projects', kind: 'section', section: 'projects' };
const perch: CatchTarget = { fishId: 'ambient:yellowPerch:0', kind: 'ambient' };

const run = (events: MachineEvent[], from: MachineContext = initialContext) => events.reduce(transition, from);

describe('fishing state machine', () => {
  it('walks the full section path idle → … → idle', () => {
    let c = initialContext;
    const steps: [MachineEvent, string][] = [
      [{ type: 'SELECT', target: pike }, 'targeting'],
      [{ type: 'CAST' }, 'casting'],
      [{ type: 'HOOK' }, 'hooked'],
      [{ type: 'REEL' }, 'reeling'],
      [{ type: 'LAND' }, 'landed'],
      [{ type: 'OPEN_PANEL' }, 'panelOpen'],
      [{ type: 'CLOSE' }, 'releasing'],
      [{ type: 'RELEASED' }, 'idle'],
    ];
    for (const [e, s] of steps) {
      c = transition(c, e);
      expect(c.state).toBe(s);
    }
    expect(c.target).toBeNull();
  });

  it('ambient fish skip the panel: landed → releasing', () => {
    const c = run([{ type: 'SELECT', target: perch }, { type: 'CAST' }, { type: 'HOOK' }, { type: 'REEL' }, { type: 'LAND' }]);
    expect(transition(c, { type: 'OPEN_PANEL' })).toBe(c);
    expect(transition(c, { type: 'RELEASE' }).state).toBe('releasing');
  });

  it('section fish cannot use the ambient RELEASE shortcut', () => {
    const c = run([{ type: 'SELECT', target: pike }, { type: 'CAST' }, { type: 'HOOK' }, { type: 'REEL' }, { type: 'LAND' }]);
    expect(transition(c, { type: 'RELEASE' })).toBe(c);
  });

  it('ignores fish clicks in every non-idle state (no double casts)', () => {
    const states = [
      run([{ type: 'SELECT', target: pike }]),
      run([{ type: 'SELECT', target: pike }, { type: 'CAST' }]),
      run([{ type: 'SELECT', target: pike }, { type: 'CAST' }, { type: 'HOOK' }]),
      run([{ type: 'SELECT', target: pike }, { type: 'CAST' }, { type: 'HOOK' }, { type: 'REEL' }]),
      run([{ type: 'SELECT', target: pike }, { type: 'CAST' }, { type: 'HOOK' }, { type: 'REEL' }, { type: 'LAND' }]),
      run([{ type: 'SELECT', target: pike }, { type: 'SKIP' }]),
      run([{ type: 'SELECT', target: pike }, { type: 'SKIP' }, { type: 'CLOSE' }]),
    ];
    for (const c of states) {
      expect(transition(c, { type: 'SELECT', target: perch })).toBe(c);
      expect(transition(c, { type: 'DEEP_LINK', target: pike })).toBe(c);
    }
  });

  it('rapid double-click: the second SELECT is ignored', () => {
    const once = transition(initialContext, { type: 'SELECT', target: pike });
    const twice = transition(once, { type: 'SELECT', target: perch });
    expect(twice).toBe(once);
    expect(twice.target).toEqual(pike);
  });

  it('skip jumps straight to the panel from any animation step', () => {
    const prefixes: MachineEvent[][] = [[], [{ type: 'CAST' }], [{ type: 'CAST' }, { type: 'HOOK' }], [{ type: 'CAST' }, { type: 'HOOK' }, { type: 'REEL' }], [{ type: 'CAST' }, { type: 'HOOK' }, { type: 'REEL' }, { type: 'LAND' }]];
    for (const p of prefixes) {
      const c = run([{ type: 'SELECT', target: pike }, ...p, { type: 'SKIP' }]);
      expect(c.state).toBe('panelOpen');
      expect(c.target).toEqual(pike);
    }
  });

  it('skipping an ambient catch goes to releasing, never to a panel', () => {
    const c = run([{ type: 'SELECT', target: perch }, { type: 'CAST' }, { type: 'SKIP' }]);
    expect(c.state).toBe('releasing');
  });

  it('skip is ignored when nothing is animating', () => {
    expect(transition(initialContext, { type: 'SKIP' })).toBe(initialContext);
    const open = run([{ type: 'SELECT', target: pike }, { type: 'SKIP' }]);
    expect(transition(open, { type: 'SKIP' })).toBe(open);
  });

  it('closing during release is ignored; release completes once', () => {
    const releasing = run([{ type: 'SELECT', target: pike }, { type: 'SKIP' }, { type: 'CLOSE' }]);
    expect(transition(releasing, { type: 'CLOSE' })).toBe(releasing);
    const idle = transition(releasing, { type: 'RELEASED' });
    expect(idle.state).toBe('idle');
    expect(transition(idle, { type: 'RELEASED' })).toBe(idle);
  });

  it('out-of-order phase events are ignored', () => {
    const t = transition(initialContext, { type: 'SELECT', target: pike });
    expect(transition(t, { type: 'HOOK' })).toBe(t);
    expect(transition(t, { type: 'LAND' })).toBe(t);
    expect(transition(t, { type: 'OPEN_PANEL' })).toBe(t);
    expect(transition(initialContext, { type: 'CAST' })).toBe(initialContext);
    expect(transition(initialContext, { type: 'CLOSE' })).toBe(initialContext);
  });

  it('deep-link entry opens the panel directly from idle', () => {
    const c = transition(initialContext, { type: 'DEEP_LINK', target: pike });
    expect(c.state).toBe('panelOpen');
    expect(c.viaDeepLink).toBe(true);
    expect(transition(c, { type: 'CLOSE' }).state).toBe('releasing');
  });

  it('deep links require a section target', () => {
    expect(transition(initialContext, { type: 'DEEP_LINK', target: perch })).toBe(initialContext);
    expect(transition(initialContext, { type: 'SELECT', target: { fishId: 'x', kind: 'section' } })).toBe(initialContext);
  });
});
