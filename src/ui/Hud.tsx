/** Heads-up UI over the scene. All content is real, semantic HTML. */
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode } from 'react';
import { portfolio, type SectionId } from '../content/portfolio';
import { AMBIENT_NAMES, AMBIENT_SPECIES, SECTIONS, sectionFishId, type AmbientSpecies, type Species } from '../content/sections';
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

/**
 * Catch one of the background fish of a species from a DOM control: the nearest one on screen,
 * so the cast is easy to follow. It is caught and released with a fact, and no panel opens.
 */
export function castForAmbient(species: AmbientSpecies, from?: Element | null) {
  const s = useStore.getState();
  if (s.machine.state !== 'idle') return;
  const ids = sceneBridge.fishIds().filter((id) => id.startsWith(`ambient:${species}:`));
  const onScreen = ids.filter((id) => sceneBridge.fishScreen(id)?.visible);
  const pool = onScreen.length ? onScreen : ids;
  const fishId = pool.sort((a, b) => sceneBridge.fishDistance(a) - sceneBridge.fishDistance(b))[0] ?? `ambient:${species}:0`;
  s.setLastFocus(from ?? document.activeElement);
  s.setOnboarded();
  startCatch({ fishId, kind: 'ambient' });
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

/** Always-visible vertical list (bottom-left) of the five section fish: picture, species, the section it opens, and caught state. */
interface FishRowProps {
  species: Species;
  name: string;
  detail: string;
  caught: boolean;
  busy: boolean;
  label: string;
  onCast: (el: HTMLButtonElement) => void;
}

/** One row of the fish lists: picture, species and what catching it does. */
function FishRow({ species, name, detail, caught, busy, label, onCast }: FishRowProps) {
  return (
    <li>
      <button
        // aria-disabled (not disabled) keeps the button focusable, so focus can return here after the panel closes
        aria-disabled={busy}
        onClick={(e) => onCast(e.currentTarget)}
        aria-label={`${label}${caught ? ' (caught)' : ''}`}
        title={`Cast for the ${name}`}
        className="group flex w-full items-center gap-2 rounded-xl border border-transparent px-1.5 py-1 text-left transition-colors hover:border-[var(--glass-border)] hover:bg-[var(--glass-ink)]/8 aria-disabled:cursor-default aria-disabled:opacity-60 aria-disabled:hover:bg-transparent"
      >
        <span className="relative shrink-0">
          <FishIllustration species={species} className={`h-6 w-12 transition-[opacity,filter] duration-500 sm:h-7 sm:w-14 ${caught ? '' : 'opacity-75 saturate-50'}`} />
          {caught && (
            <span aria-hidden className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[0.6rem] font-bold text-accent-ink">
              ✓
            </span>
          )}
        </span>
        <span className="min-w-0">
          <span className="block text-[0.8rem] font-semibold leading-tight">{name}</span>
          <span className="block whitespace-nowrap text-[0.72rem] leading-tight opacity-80">→ {detail}</span>
        </span>
      </button>
    </li>
  );
}

const narrowScreen = () => typeof matchMedia !== 'undefined' && matchMedia('(max-width: 639px)').matches;

/** A titled fish list. The title collapses it, so on small screens it can be tucked away. */
function FishListBox({
  id,
  title,
  count,
  total,
  statusLabel,
  defaultOpen = true,
  children,
}: {
  id: string;
  title: string;
  count: number;
  total: number;
  statusLabel: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <nav aria-labelledby={id} className="glass themed pointer-events-auto w-[14rem] shrink-0 rounded-2xl px-2 pb-1.5 pt-1.5 sm:w-[14.5rem]">
      <div className={`flex items-baseline justify-between gap-2 px-1.5 ${open ? 'pb-1' : ''}`}>
        <h2 id={id} className="font-display text-sm font-semibold">
          <button type="button" aria-expanded={open} aria-controls={`${id}-list`} onClick={() => setOpen((o) => !o)} className="flex items-center gap-1 whitespace-nowrap text-left">
            {title}
            <span aria-hidden className={`text-[0.65rem] opacity-70 transition-transform ${open ? '' : '-rotate-90'}`}>
              ▾
            </span>
          </button>
        </h2>
        <p role="status" aria-label={statusLabel} className="shrink-0 font-mono text-xs opacity-80">
          {count} / {total}
        </p>
      </div>
      <ul id={`${id}-list`} hidden={!open} className="flex flex-col gap-0.5">
        {children}
      </ul>
    </nav>
  );
}

export function FishCaughtList() {
  const caught = useStore((s) => s.caught);
  const busy = useStore((s) => s.machine.state !== 'idle');
  return (
    <FishListBox id="fish-caught-title" title="Fish caught" count={caught.length} total={SECTIONS.length} statusLabel={`${caught.length} of ${SECTIONS.length} species caught`}>
      {SECTIONS.map((s) => (
        <FishRow
          key={s.id}
          species={s.species}
          name={s.speciesName}
          detail={s.navLabel}
          caught={caught.includes(s.id)}
          busy={busy}
          label={`${s.speciesName}: opens ${s.title}`}
          onCast={(el) => castFor(s.id, el)}
        />
      ))}
    </FishListBox>
  );
}

/** Every background fish in the lake: each one can be caught and released for a fact. */
export function OtherFishList() {
  const caught = useStore((s) => s.caughtAmbient);
  const busy = useStore((s) => s.machine.state !== 'idle');
  const n = caught.filter((c) => AMBIENT_SPECIES.includes(c)).length;
  return (
    <FishListBox id="other-fish-title" title="Other fish to catch" defaultOpen={!narrowScreen()} count={n} total={AMBIENT_SPECIES.length} statusLabel={`${n} of ${AMBIENT_SPECIES.length} other fish caught`}>
      {AMBIENT_SPECIES.map((sp) => (
        <FishRow
          key={sp}
          species={sp}
          name={AMBIENT_NAMES[sp]}
          detail="Catch & release"
          caught={caught.includes(sp)}
          busy={busy}
          label={`${AMBIENT_NAMES[sp]}: catch and release`}
          onCast={(el) => castForAmbient(sp, el)}
        />
      ))}
    </FishListBox>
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
    <div className="pointer-events-none fixed bottom-3 right-3 z-40 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col gap-2 sm:bottom-6 sm:right-6" aria-live="polite" role="region" aria-label="Notifications">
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
          className="pointer-events-none fixed left-1/2 top-32 z-30 -translate-x-1/2 rounded-full bg-black/35 px-3 py-1 text-xs text-white sm:bottom-6 sm:top-auto"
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
