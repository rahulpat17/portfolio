/**
 * Finite state machine for the fishing interaction.
 *
 *   idle → targeting → casting → hooked → reeling → landed → panelOpen → releasing → idle
 *
 * Ambient (non-section) fish skip `panelOpen`: landed → releasing.
 * The machine is pure: `transition(ctx, event)` returns a new context, or the SAME object
 * when the event is not valid in the current state (so callers can detect "ignored").
 */
import type { SectionId } from '../content/portfolio';

export type FishingState =
  | 'idle'
  | 'targeting'
  | 'casting'
  | 'hooked'
  | 'reeling'
  | 'landed'
  | 'panelOpen'
  | 'releasing';

export interface CatchTarget {
  fishId: string;
  kind: 'section' | 'ambient';
  section?: SectionId;
}

export interface MachineContext {
  state: FishingState;
  target: CatchTarget | null;
  /** True when the panel was opened from a deep link (no catch sequence played). */
  viaDeepLink: boolean;
}

export type MachineEvent =
  | { type: 'SELECT'; target: CatchTarget }
  | { type: 'DEEP_LINK'; target: CatchTarget }
  | { type: 'CAST' }
  | { type: 'HOOK' }
  | { type: 'REEL' }
  | { type: 'LAND' }
  | { type: 'OPEN_PANEL' }
  | { type: 'RELEASE' }
  | { type: 'SKIP' }
  | { type: 'CLOSE' }
  | { type: 'RELEASED' };

export const initialContext: MachineContext = { state: 'idle', target: null, viaDeepLink: false };

/** States during which the catch animation is playing (and can be skipped). */
export const SKIPPABLE: ReadonlySet<FishingState> = new Set(['targeting', 'casting', 'hooked', 'reeling', 'landed']);

const LINEAR: Partial<Record<MachineEvent['type'], [FishingState, FishingState]>> = {
  CAST: ['targeting', 'casting'],
  HOOK: ['casting', 'hooked'],
  REEL: ['hooked', 'reeling'],
  LAND: ['reeling', 'landed'],
};

export function transition(ctx: MachineContext, event: MachineEvent): MachineContext {
  const { state, target } = ctx;

  switch (event.type) {
    case 'SELECT':
      if (state !== 'idle') return ctx;
      if (event.target.kind === 'section' && !event.target.section) return ctx;
      return { state: 'targeting', target: event.target, viaDeepLink: false };

    case 'DEEP_LINK':
      if (state !== 'idle' || event.target.kind !== 'section' || !event.target.section) return ctx;
      return { state: 'panelOpen', target: event.target, viaDeepLink: true };

    case 'CAST':
    case 'HOOK':
    case 'REEL':
    case 'LAND': {
      const [from, to] = LINEAR[event.type]!;
      return state === from ? { ...ctx, state: to } : ctx;
    }

    case 'OPEN_PANEL':
      if (state !== 'landed' || target?.kind !== 'section') return ctx;
      return { ...ctx, state: 'panelOpen' };

    case 'RELEASE':
      if (state !== 'landed' || target?.kind !== 'ambient') return ctx;
      return { ...ctx, state: 'releasing' };

    case 'SKIP':
      if (!SKIPPABLE.has(state) || !target) return ctx;
      return { ...ctx, state: target.kind === 'section' ? 'panelOpen' : 'releasing' };

    case 'CLOSE':
      if (state !== 'panelOpen') return ctx;
      return { ...ctx, state: 'releasing' };

    case 'RELEASED':
      if (state !== 'releasing') return ctx;
      return initialContext;

    default:
      return ctx;
  }
}

export const isBusy = (s: FishingState) => s !== 'idle';
