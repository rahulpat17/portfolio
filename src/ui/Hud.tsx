/** Heads-up UI over the scene. All content is real, semantic HTML. */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent } from 'react';
import { portfolio, type SectionId } from '../content/portfolio';
import { AMBIENT_NAMES, SECTIONS, sectionFishId, type AmbientSpecies } from '../content/sections';
import { SKIPPABLE } from '../state/fishingMachine';
import { openDeepLink, skipCatch, startCatch } from '../state/sequence';
import { useStore, type TimeOfDay } from '../state/store';
import { sceneBridge } from '../lib/sceneBridge';
import { FishIllustration } from './FishIllustration';

const BASE = import.meta.env.BASE_URL;

/** Start the catch for a section from a DOM control (keyboard / screen reader path). */
export function castFor(section: SectionId, from?: Element | null) {
  const s = useStore.getState();
  if (s.machine.state !== 'idle') return;
  s.setLastFocus(from ?? document.activeElement);
  s.setOnboarded();
  if (s.webgl && s.sceneReady) startCatch({ fishId: sectionFishId(section), kind: 'section', section });
  else openDeepLink(section);
}

export function Header() {
  const { name, discipline, university } = portfolio.profile;
  return (
    <header className="glass themed pointer-events-auto rounded-2xl px-4 py-2.5 sm:px-5 sm:py-3">
      <h1 className="font-display text-lg font-semibold leading-tight sm:text-2xl">{name}</h1>
      <p className="text-xs opacity-80 sm:text-sm">
        {discipline} · {university}
      </p>
    </header>
  );
}

const TOD: { id: TimeOfDay; label: string; icon: string }[] = [
  { id: 'day', label: 'Day', icon: '☀' },
  { id: 'dusk', label: 'Dusk', icon: '🌅' },
  { id: 'night', label: 'Night', icon: '🌙' },
];

function TimeToggle() {
  const tod = useStore((s) => s.timeOfDay);
  const set = useStore((s) => s.setTimeOfDay);
  const refsBtn = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: RKeyboardEvent) => {
    const i = TOD.findIndex((t) => t.id === tod);
    let n = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % TOD.length;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i - 1 + TOD.length) % TOD.length;
    if (n >= 0) {
      e.preventDefault();
      set(TOD[n].id);
      refsBtn.current[n]?.focus();
    }
  };
  return (
    <div role="radiogroup" aria-label="Time of day" className="glass themed flex rounded-full p-1" onKeyDown={onKey}>
      {TOD.map((t, i) => {
        const active = tod === t.id;
        return (
          <button
            key={t.id}
            ref={(el) => {
              refsBtn.current[i] = el;
            }}
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => set(t.id)}
            className={`relative rounded-full px-2.5 py-1.5 text-sm transition-colors sm:px-3 ${active ? '' : 'opacity-75 hover:opacity-100'}`}
          >
            {active && <motion.span layoutId="tod-pill" className="absolute inset-0 rounded-full bg-[var(--glass-ink)]/12 ring-1 ring-[var(--glass-border)]" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <span aria-hidden className="relative">
              {t.icon}
            </span>
            <span className="relative ml-1.5 hidden sm:inline">{t.label}</span>
            <span className="sr-only sm:hidden">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Controls() {
  const sound = useStore((s) => s.sound);
  const setSound = useStore((s) => s.setSound);
  return (
    <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2" data-noskip>
      <TimeToggle />
      <button onClick={() => setSound(!sound)} aria-pressed={sound} aria-label={sound ? 'Mute sound' : 'Turn sound on'} className="glass themed flex h-10 w-10 items-center justify-center rounded-full text-base">
        <span aria-hidden>{sound ? '🔊' : '🔇'}</span>
      </button>
      <a href={`${BASE}quick/`} className="glass themed rounded-full px-4 py-2 text-sm font-medium">
        Quick View
      </a>
    </div>
  );
}

function TackleIcon() {
  return (
    <svg aria-hidden width="26" height="22" viewBox="0 0 26 22" fill="none">
      <rect x="1.5" y="7" width="23" height="13.5" rx="2.5" fill="#2f5d45" stroke="currentColor" strokeWidth="1.2" />
      <path d="M1.5 11.5h23" stroke="currentColor" strokeWidth="1.2" />
      <path d="M9 7V4.5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2V7" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11" y="10" width="4" height="3" rx="0.8" fill="#d8d2c4" />
    </svg>
  );
}

export function TackleBox() {
  const open = useStore((s) => s.tackleOpen);
  const setOpen = useStore((s) => s.setTackleOpen);
  const caught = useStore((s) => s.caught);
  const busy = useStore((s) => s.machine.state !== 'idle');
  const btn = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    first.current?.focus();
    const onDown = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node) && !btn.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open, setOpen]);

  const onKey = (e: RKeyboardEvent) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      setOpen(false);
      btn.current?.focus();
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>('button') ?? []);
      const i = items.indexOf(document.activeElement as HTMLButtonElement);
      const n = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
      items[n]?.focus();
    }
  };

  return (
    <div className="pointer-events-auto relative" onKeyDown={onKey}>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menu}
            id="tackle-menu"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="glass themed absolute bottom-14 left-0 w-[17.5rem] rounded-2xl p-2"
          >
            <p className="px-3 pb-1 pt-2 font-display text-sm italic opacity-80">Tackle box · pick a fish</p>
            <ul>
              {SECTIONS.map((s, i) => (
                <li key={s.id}>
                  <button
                    ref={i === 0 ? first : undefined}
                    disabled={busy}
                    onClick={() => {
                      setOpen(false);
                      castFor(s.id, btn.current);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-[var(--glass-ink)]/8 disabled:opacity-50"
                  >
                    <FishIllustration species={s.species} detailed={false} className="h-6 w-12 shrink-0" />
                    <span className="flex-1">
                      <span className="block text-sm font-semibold">{s.navLabel}</span>
                      <span className="block text-xs opacity-75">{s.speciesName}</span>
                    </span>
                    {caught.includes(s.id) && (
                      <span aria-label="caught" className="text-xs opacity-75">
                        ✓
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        ref={btn}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="tackle-menu"
        className="glass themed flex h-12 items-center gap-2 rounded-full pl-3 pr-4 text-sm font-medium"
      >
        <TackleIcon />
        <span className="whitespace-nowrap">Tackle box</span>
      </button>
    </div>
  );
}

export function CatchLog() {
  const caught = useStore((s) => s.caught);
  return (
    <div className="glass themed pointer-events-auto flex items-center gap-2 rounded-full px-3 py-1.5" aria-label={`Catch log: ${caught.length} of ${SECTIONS.length} species caught`} role="status">
      <ul className="hidden gap-1 min-[420px]:flex" aria-hidden>
        {SECTIONS.map((s) => (
          <li key={s.id} className={`transition-opacity duration-500 ${caught.includes(s.id) ? 'opacity-100' : 'opacity-25 grayscale'}`}>
            <FishIllustration species={s.species} detailed={false} className="h-4 w-8" />
          </li>
        ))}
      </ul>
      <span className="whitespace-nowrap font-mono text-xs">
        <span aria-hidden className="mr-1 min-[420px]:hidden">🐟</span>
        {caught.length} / {SECTIONS.length} <span className="hidden sm:inline">species caught</span>
      </span>
    </div>
  );
}

export function Toasts() {
  const toasts = useStore((s) => s.toasts);
  const dismiss = useStore((s) => s.dismissToast);
  useEffect(() => {
    const timers = toasts.filter((t) => t.duration > 0).map((t) => window.setTimeout(() => dismiss(t.id), t.duration));
    return () => timers.forEach(clearTimeout);
  }, [toasts, dismiss]);
  return (
    <div className="pointer-events-none fixed bottom-20 right-3 z-40 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col gap-2 sm:bottom-6 sm:right-6" aria-live="polite" role="region" aria-label="Notifications">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            className="glass themed pointer-events-auto rounded-2xl p-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex-1">
                <p className="font-display text-[0.98rem] font-semibold leading-snug">{t.title}</p>
                {t.body && <p className="mt-1 text-sm leading-snug opacity-85">{t.body}</p>}
                {t.actions && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {t.actions.map((a) =>
                      a.href ? (
                        <a key={a.label} href={a.href} download={a.download || undefined} className="rounded-full bg-[var(--glass-ink)] px-3 py-1.5 text-xs font-semibold text-[var(--glass)]">
                          {a.label}
                        </a>
                      ) : (
                        <button
                          key={a.label}
                          onClick={() => {
                            dismiss(t.id);
                            if (a.section) castFor(a.section);
                          }}
                          className="rounded-full border border-[var(--glass-ink)] px-3 py-1.5 text-xs font-semibold"
                        >
                          {a.label}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </div>
              <button onClick={() => dismiss(t.id)} aria-label="Dismiss notification" className="-mr-1 -mt-1 rounded-full px-2 py-1 text-sm opacity-70 hover:opacity-100">
                ✕
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Tiny "Click to skip" hint + global skip on click / Space / Enter during the catch animation. */
export function SkipHint() {
  const state = useStore((s) => s.machine.state);
  const kind = useStore((s) => s.machine.target?.kind);
  const show = SKIPPABLE.has(state);
  useEffect(() => {
    if (!show) return;
    const started = performance.now();
    // Controls (time of day, sound, Quick View) keep working mid-animation without skipping.
    const exempt = (t: EventTarget | null) => t instanceof Element && !!t.closest('[data-noskip]');
    const onClick = (e: MouseEvent) => {
      if (performance.now() - started > 250 && !exempt(e.target)) skipCatch();
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && performance.now() - started > 250 && !exempt(e.target)) {
        e.preventDefault();
        skipCatch();
      }
    };
    window.addEventListener('click', onClick, true);
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('keydown', onKey, true);
    };
  }, [show]);
  return (
    <AnimatePresence>
      {show && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.85 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-black/35 px-3 py-1 text-xs text-white sm:bottom-20"
        >
          {kind === 'ambient' ? 'Catch & release · click to skip' : 'Click to skip'}
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Label that follows the hovered section fish, e.g. "Northern Pike · Projects". */
export function HoverLabel() {
  const hovered = useStore((s) => s.hovered);
  const el = useRef<HTMLDivElement>(null);
  const meta = SECTIONS.find((s) => sectionFishId(s.id) === hovered);
  const ambientName = hovered?.startsWith('ambient:') ? AMBIENT_NAMES[hovered.split(':')[1] as AmbientSpecies] : null;

  useEffect(() => {
    document.body.classList.toggle('hook-cursor', !!hovered);
    if (!hovered) return;
    let raf = 0;
    const tick = () => {
      const pos = sceneBridge.fishScreen(hovered, 0.5);
      if (pos && el.current) {
        el.current.style.transform = `translate(${pos.x}px, ${pos.y}px) translate(-50%, -120%)`;
        el.current.style.opacity = pos.visible ? '1' : '0';
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [hovered]);

  useEffect(() => () => document.body.classList.remove('hook-cursor'), []);

  if (!meta && !ambientName) return null;
  return (
    <div ref={el} className="glass themed pointer-events-none fixed left-0 top-0 z-30 whitespace-nowrap rounded-full px-3 py-1 text-sm font-medium" style={{ opacity: 0 }} aria-hidden>
      {meta ? (
        <>
          <span className="font-display italic">{meta.speciesName}</span> · {meta.title.split(' · ')[0]}
        </>
      ) : (
        <span className="opacity-90">{ambientName}</span>
      )}
    </div>
  );
}

/** First-visit hint pointing at the nearest section fish. */
export function Onboarding() {
  const onboarded = useStore((s) => s.onboarded);
  const ready = useStore((s) => s.sceneReady);
  const setOnboarded = useStore((s) => s.setOnboarded);
  const el = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (onboarded || !ready) return;
    const t = window.setTimeout(() => setVisible(true), 900);
    const dismiss = () => setOnboarded();
    window.addEventListener('pointerdown', dismiss, { once: true });
    window.addEventListener('keydown', dismiss, { once: true });
    let raf = 0;
    const tick = () => {
      // nearest section fish to the camera that is on screen
      let best: { x: number; y: number } | null = null;
      let bestD = Infinity;
      for (const s of SECTIONS) {
        const id = sectionFishId(s.id);
        const pos = sceneBridge.fishScreen(id);
        const d = sceneBridge.fishDistance(id);
        if (pos?.visible && d < bestD) {
          bestD = d;
          best = { x: pos.x, y: pos.y };
        }
      }
      if (best && el.current) el.current.style.transform = `translate(${best.x}px, ${best.y}px) translate(-50%, -100%)`;
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => {
      window.clearTimeout(t);
      cancelAnimationFrame(raf);
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('keydown', dismiss);
    };
  }, [onboarded, ready, setOnboarded]);

  return (
    <AnimatePresence>
      {visible && !onboarded && (
        <motion.div ref={el} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-none fixed left-0 top-0 z-30 flex flex-col items-center" role="status">
          <span className="glass themed mb-2 rounded-full px-4 py-2 text-sm font-medium">Click a fish to cast your line</span>
          <svg className="pulse-hook" aria-hidden width="28" height="40" viewBox="0 0 28 40" fill="none">
            <path d="M14 2v22a8 8 0 0 1-16 0" transform="translate(8 0)" stroke="white" strokeWidth="3" strokeLinecap="round" />
            <path d="M6 22l-3 4" transform="translate(8 0)" stroke="white" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Screen-reader / keyboard mirror of the clickable fish. Visible when focused. */
export function A11yFishLayer() {
  const busy = useStore((s) => s.machine.state !== 'idle');
  return (
    <nav aria-label="Fish in the lake" className="sr-only-focusable fixed left-1/2 top-24 z-40 -translate-x-1/2">
      <ul className="glass themed flex flex-wrap justify-center gap-2 rounded-2xl p-3">
        {SECTIONS.map((s) => (
          <li key={s.id}>
            <button
              disabled={busy}
              onClick={(e) => castFor(s.id, e.currentTarget)}
              className="rounded-full border border-[var(--glass-border)] px-3 py-1.5 text-sm"
              aria-label={`Cast for the ${s.speciesName}: opens ${s.title}`}
            >
              {s.speciesName} · {s.navLabel}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
