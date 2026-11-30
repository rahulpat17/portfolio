/** Field-journal panel: an accessible modal dialog (centred card on desktop, swipeable bottom sheet on mobile). */
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { aboutIsEmpty, portfolio, type SectionId } from '../content/portfolio';
import { catchDataLine, sectionById } from '../content/sections';
import { closePanel } from '../state/sequence';
import { useStore } from '../state/store';
import { FishIllustration } from './FishIllustration';
import { lightboxState } from './lightbox';

const SECTIONS: Record<SectionId, React.LazyExoticComponent<ComponentType>> = {
  experience: lazy(() => import('./sections/Experience')),
  projects: lazy(() => import('./sections/Projects')),
  about: lazy(() => import('./sections/About')),
  contact: lazy(() => import('./sections/Contact')),
  resume: lazy(() => import('./sections/Resume')),
};

function countFor(id: SectionId) {
  if (id === 'experience') return portfolio.experience.length;
  if (id === 'projects') return portfolio.projects.length;
  if (id === 'about') return aboutIsEmpty() ? 0 : 1;
  return 0;
}

const useIsMobile = () => {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, object, [tabindex]:not([tabindex="-1"])';

function PanelBody({ section, onClose }: { section: SectionId; onClose: () => void }) {
  const meta = sectionById(section);
  const tod = useStore((s) => s.timeOfDay);
  const reduced = useStore((s) => s.reducedMotion);
  const mobile = useIsMobile();
  const card = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const restore = useRef<Element | null>(null);
  const downOnBackdrop = useRef(false);
  const drag = useDragControls();
  const Section = SECTIONS[section];
  const titleId = `panel-title-${section}`;

  // Focus management: move focus in, trap it, give it back on close.
  useEffect(() => {
    restore.current = useStore.getState().lastFocus ?? document.activeElement;
    const t = window.setTimeout(() => closeBtn.current?.focus({ preventScroll: true }), 30);
    return () => {
      window.clearTimeout(t);
      const el = restore.current as HTMLElement | null;
      if (el && document.contains(el) && el !== document.body) el.focus({ preventScroll: true });
      useStore.getState().setLastFocus(null);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (lightboxState.open) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab' || !card.current) return;
      const items = Array.from(card.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (!card.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  const wipe = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : mobile
      ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } }
      : {
          initial: { clipPath: 'circle(0% at 50% 62%)', opacity: 0.6, scale: 0.98 },
          animate: { clipPath: 'circle(150% at 50% 62%)', opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.97, y: 12 },
        };

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0.15 : 0.35 }}
    >
      <div
        className="absolute inset-0 themed"
        style={{ background: 'var(--backdrop)', backdropFilter: 'blur(5px)', WebkitBackdropFilter: 'blur(5px)' }}
        onPointerDown={(e) => (downOnBackdrop.current = e.target === e.currentTarget)}
        onClick={(e) => {
          if (downOnBackdrop.current && e.target === e.currentTarget) onClose();
          downOnBackdrop.current = false;
        }}
        aria-hidden
      />
      {!reduced && !mobile && (
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[62%] -translate-x-1/2 -translate-y-1/2">
          {[0, 0.12, 0.24].map((d) => (
            <motion.span
              key={d}
              className="absolute left-1/2 top-1/2 block rounded-full border-2 border-white/60"
              initial={{ width: 0, height: 0, x: '-50%', y: '-50%', opacity: 0.8 }}
              animate={{ width: 900, height: 900, opacity: 0 }}
              transition={{ duration: 1.1, delay: d, ease: 'easeOut' }}
            />
          ))}
        </div>
      )}
      <motion.div
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="panel"
        data-section={section}
        className="paper relative flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-[22px] shadow-[var(--shadow-lg)] sm:max-h-[85vh] sm:max-w-[880px] sm:rounded-[20px]"
        {...wipe}
        transition={{ duration: reduced ? 0.15 : mobile ? 0.38 : 0.6, ease: [0.22, 1, 0.36, 1] }}
        drag={mobile && !reduced ? 'y' : false}
        dragListener={false}
        dragControls={drag}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={onDragEnd}
      >
        {mobile && (
          <div
            className="flex shrink-0 cursor-grab touch-none justify-center pb-1 pt-2.5"
            onPointerDown={(e) => drag.start(e)}
            aria-hidden
          >
            <span className="h-1.5 w-10 rounded-full bg-ink/25" />
          </div>
        )}
        <header className="relative flex shrink-0 items-center gap-4 border-b border-rule px-5 pb-4 pt-3 sm:px-8 sm:pt-6">
          <FishIllustration species={meta.species} className="h-14 w-28 shrink-0 drop-shadow-sm sm:h-20 sm:w-40" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-sm italic text-ink-muted">{meta.speciesName}</p>
            <h2 id={titleId} className="font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem]">
              {meta.title}
            </h2>
            <p className="mt-1 font-mono text-[0.7rem] uppercase tracking-wider text-ink-muted">{catchDataLine(section, tod, countFor(section))}</p>
          </div>
          <button
            ref={closeBtn}
            onClick={onClose}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-xl text-ink hover:bg-ink/10 sm:right-5 sm:top-5"
            aria-label={`Close ${meta.title} and release the ${meta.speciesName}`}
          >
            ✕
          </button>
        </header>
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-8" data-panel-scroll>
          <Suspense fallback={<p className="text-ink-muted">Opening the journal…</p>}>
            <Section />
          </Suspense>
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Panel() {
  const machine = useStore((s) => s.machine);
  const open = machine.state === 'panelOpen' && machine.target?.section;
  const section = open ? machine.target!.section! : null;
  return <AnimatePresence>{section && <PanelBody key={section} section={section} onClose={closePanel} />}</AnimatePresence>;
}
