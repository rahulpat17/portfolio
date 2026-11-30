import { create } from 'zustand';
import type { SectionId } from '../content/portfolio';
import { clock } from './clock';
import { initialContext, transition, type MachineContext, type MachineEvent } from './fishingMachine';

export type TimeOfDay = 'day' | 'dusk' | 'night';
export type Quality = 'high' | 'medium' | 'low';

export interface Toast {
  id: number;
  title: string;
  body?: string;
  actions?: { label: string; href?: string; section?: SectionId; download?: boolean }[];
  /** ms; 0 = sticky until dismissed */
  duration: number;
}

const LS = {
  tod: 'gf.timeOfDay',
  sound: 'gf.sound',
  caught: 'gf.caught',
  limit: 'gf.limitToast',
  onboarding: 'gf.onboarded',
};

const read = (k: string): string | null => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* private mode: ignore */
  }
};

export function timeOfDayFromClock(date = new Date()): TimeOfDay {
  const h = date.getHours() + date.getMinutes() / 60;
  if (h >= 6.5 && h < 17.5) return 'day';
  if ((h >= 17.5 && h < 20.5) || (h >= 5 && h < 6.5)) return 'dusk';
  return 'night';
}

function initialTimeOfDay(): TimeOfDay {
  const fromUrl = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('tod') : null;
  if (fromUrl === 'day' || fromUrl === 'dusk' || fromUrl === 'night') return fromUrl;
  const saved = read(LS.tod);
  if (saved === 'day' || saved === 'dusk' || saved === 'night') return saved;
  return timeOfDayFromClock();
}

function initialQuality(): Quality {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('q') : null;
  return q === 'low' || q === 'medium' ? q : 'high';
}

function initialCaught(): SectionId[] {
  try {
    const v = JSON.parse(read(LS.caught) ?? '[]');
    return Array.isArray(v) ? (v as SectionId[]) : [];
  } catch {
    return [];
  }
}

export interface AppState {
  machine: MachineContext;
  /** Clock time when the current machine state began, and its planned duration (s). */
  phaseStart: number;
  phaseDuration: number;
  dispatch: (e: MachineEvent, duration?: number) => boolean;
  setPhaseDuration: (d: number) => void;

  timeOfDay: TimeOfDay;
  setTimeOfDay: (t: TimeOfDay) => void;

  sound: boolean;
  setSound: (on: boolean) => void;

  caught: SectionId[];
  markCaught: (id: SectionId) => void;
  limitToastShown: boolean;
  setLimitToastShown: () => void;
  /** Fish ids caught this session (repeat catches are compressed). */
  caughtThisSession: string[];

  toasts: Toast[];
  pushToast: (t: Omit<Toast, 'id' | 'duration'> & { duration?: number }) => void;
  dismissToast: (id: number) => void;

  hovered: string | null;
  setHovered: (id: string | null) => void;

  onboarded: boolean;
  setOnboarded: () => void;

  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;

  quality: Quality;
  setQuality: (q: Quality) => void;

  sceneReady: boolean;
  setSceneReady: () => void;
  loadProgress: number;
  setLoadProgress: (p: number) => void;

  tackleOpen: boolean;
  setTackleOpen: (v: boolean) => void;

  /** Element to return focus to when the panel closes (set when a catch starts from a DOM control). */
  lastFocus: Element | null;
  setLastFocus: (el: Element | null) => void;

  webgl: boolean;
  setWebgl: (v: boolean) => void;
}

let toastId = 1;

export const useStore = create<AppState>((set, get) => ({
  machine: initialContext,
  phaseStart: 0,
  phaseDuration: 0,
  dispatch: (e, duration = 0) => {
    const prev = get().machine;
    const next = transition(prev, e);
    if (next === prev) return false;
    set({ machine: next, phaseStart: clock.now, phaseDuration: duration });
    return true;
  },
  setPhaseDuration: (d) => set({ phaseDuration: d }),

  timeOfDay: initialTimeOfDay(),
  setTimeOfDay: (t) => {
    write(LS.tod, t);
    set({ timeOfDay: t });
  },

  sound: read(LS.sound) === '1',
  setSound: (on) => {
    write(LS.sound, on ? '1' : '0');
    set({ sound: on });
  },

  caught: initialCaught(),
  markCaught: (id) => {
    const cur = get().caught;
    if (cur.includes(id)) return;
    const next = [...cur, id];
    write(LS.caught, JSON.stringify(next));
    set({ caught: next });
  },
  limitToastShown: read(LS.limit) === '1',
  setLimitToastShown: () => {
    write(LS.limit, '1');
    set({ limitToastShown: true });
  },
  caughtThisSession: [],

  toasts: [],
  pushToast: (t) => {
    const toast: Toast = { duration: 5200, ...t, id: toastId++ };
    set({ toasts: [...get().toasts.slice(-2), toast] });
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),

  hovered: null,
  setHovered: (id) => {
    if (get().hovered !== id) set({ hovered: id });
  },

  onboarded: read(LS.onboarding) === '1',
  setOnboarded: () => {
    if (get().onboarded) return;
    write(LS.onboarding, '1');
    set({ onboarded: true });
  },

  reducedMotion:
    typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  setReducedMotion: (v) => set({ reducedMotion: v }),

  quality: initialQuality(),
  setQuality: (q) => set({ quality: q }),

  sceneReady: false,
  setSceneReady: () => set({ sceneReady: true }),
  loadProgress: 0,
  setLoadProgress: (p) => set({ loadProgress: Math.max(get().loadProgress, p) }),

  tackleOpen: false,
  setTackleOpen: (v) => set({ tackleOpen: v }),

  lastFocus: null,
  setLastFocus: (el) => set({ lastFocus: el }),

  webgl: true,
  setWebgl: (v) => set({ webgl: v }),
}));

/** Progress (0..1) through the current machine phase, on the shared clock. */
export function phaseProgress(): number {
  const { phaseStart, phaseDuration } = useStore.getState();
  if (phaseDuration <= 0) return 1;
  return Math.min(1, Math.max(0, (clock.now - phaseStart) / phaseDuration));
}
