import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { portfolio, type Discipline, type Project, type ProjectImage } from '../../content/portfolio';
import { useStore } from '../../state/store';
import { lightboxState } from '../lightbox';


const DISCIPLINES: Discipline[] = ['Mechanical', 'Embedded', 'Software & AI', 'Simulation'];

function Lightbox({ images, index, onClose }: { images: ProjectImage[]; index: number; onClose: () => void }) {
  const [i, setI] = useState(index);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prevFocus = useRef<Element | null>(null);
  useEffect(() => {
    lightboxState.open = true;
    prevFocus.current = document.activeElement;
    closeRef.current?.focus();
    return () => {
      lightboxState.open = false;
      (prevFocus.current as HTMLElement | null)?.focus?.();
    };
  }, []);
  const onKey = (e: React.KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') onClose();
    if (e.key === 'ArrowRight') setI((v) => (v + 1) % images.length);
    if (e.key === 'ArrowLeft') setI((v) => (v - 1 + images.length) % images.length);
    if (e.key === 'Tab') {
      const f = (e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('button');
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  const img = images[i];
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Image ${i + 1} of ${images.length}: ${img.alt}`}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4"
      onKeyDown={onKey}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <figure className="flex max-h-full max-w-5xl flex-col items-center">
        <img src={img.src} alt={img.alt} className="max-h-[78vh] w-auto rounded-md object-contain shadow-2xl" />
        <figcaption className="mt-3 text-center text-sm text-white/85">{img.alt}</figcaption>
      </figure>
      <button ref={closeRef} onClick={onClose} className="absolute right-4 top-4 rounded-full bg-white/15 px-3 py-1.5 text-sm text-white hover:bg-white/25" aria-label="Close image">
        ✕
      </button>
      {images.length > 1 && (
        <>
          <button onClick={() => setI((v) => (v - 1 + images.length) % images.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-3 py-2 text-white hover:bg-white/25" aria-label="Previous image">
            ‹
          </button>
          <button onClick={() => setI((v) => (v + 1) % images.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/15 px-3 py-2 text-white hover:bg-white/25" aria-label="Next image">
            ›
          </button>
        </>
      )}
    </div>,
    document.body,
  );
}

function Thumb({ p }: { p: Project }) {
  if (p.images[0])
    return <img src={p.images[0].src} alt={p.images[0].alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />;
  const initials = p.title
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-lake/80 to-pine/90" aria-hidden>
      <span className="font-display text-3xl font-semibold tracking-wide text-birch/90">{initials}</span>
    </div>
  );
}

function ProjectCard({ p, expanded, onToggle, onImage }: { p: Project; expanded: boolean; onToggle: () => void; onImage: (i: number) => void }) {
  const reduced = useStore((s) => s.reducedMotion);
  const links = Object.entries(p.links).filter(([, v]) => !!v) as [string, string][];
  const id = `proj-${p.id}`;
  return (
    <motion.li layout={!reduced} className={`overflow-hidden rounded-xl border border-rule bg-paper-2/60 shadow-sm ${expanded ? 'sm:col-span-2' : ''}`}>
      <button onClick={onToggle} aria-expanded={expanded} aria-controls={`${id}-detail`} className={`group flex w-full flex-col text-left ${expanded ? 'sm:flex-row' : ''}`}>
        <div className={`relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-chip ${expanded ? 'sm:w-2/5' : ''}`}>
          <Thumb p={p} />
        </div>
        <div className="flex flex-1 flex-col gap-1.5 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={id} className="font-display text-lg font-semibold leading-tight text-ink group-hover:underline">
              {p.title}
            </h3>
            {p.status && <span className="rounded-full border border-accent px-2 py-0.5 text-[0.68rem] font-semibold uppercase tracking-wide text-accent">{p.status}</span>}
          </div>
          <p className="font-mono text-[0.72rem] text-ink-muted">
            {p.context} · {p.date}
          </p>
          <p className="text-[0.93rem] leading-snug text-ink">{p.hook}</p>
          <ul className="mt-1 flex flex-wrap gap-1.5" aria-label="Tools">
            {p.tools.slice(0, expanded ? undefined : 4).map((t) => (
              <li key={t} className="chip">
                {t}
              </li>
            ))}
          </ul>
          <span className="mt-auto pt-1 text-xs font-medium text-link">{expanded ? 'Show less ↑' : 'Read more ↓'}</span>
        </div>
      </button>
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            id={`${id}-detail`}
            role="region"
            aria-labelledby={id}
            initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduced ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <dl className="grid gap-3 border-t border-rule px-4 py-4 text-[0.93rem] leading-relaxed sm:grid-cols-3">
              {p.problem && (
                <div>
                  <dt className="font-display text-sm font-semibold text-ink">Problem</dt>
                  <dd className="text-ink">{p.problem}</dd>
                </div>
              )}
              <div>
                <dt className="font-display text-sm font-semibold text-ink">Approach</dt>
                <dd className="text-ink">{p.approach}</dd>
              </div>
              {p.result && (
                <div>
                  <dt className="font-display text-sm font-semibold text-ink">Result</dt>
                  <dd className="text-ink">{p.result}</dd>
                </div>
              )}
            </dl>
            {p.images.length > 0 && (
              <ul className="flex gap-2 overflow-x-auto px-4 pb-4" aria-label="Gallery">
                {p.images.map((im, i) => (
                  <li key={im.src}>
                    <button onClick={() => onImage(i)} className="block overflow-hidden rounded-md border border-rule" aria-label={`Enlarge image: ${im.alt}`}>
                      <img src={im.src} alt="" loading="lazy" className="h-24 w-36 object-cover transition-transform duration-300 hover:scale-105" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {links.length > 0 && (
              <div className="flex flex-wrap gap-2 px-4 pb-4">
                {links.map(([k, href]) => (
                  <a key={k} href={href} target="_blank" rel="noreferrer" className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-accent-ink">
                    {k === 'github' ? 'GitHub' : k === 'demo' ? 'Live demo' : 'Report'} ↗
                  </a>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export default function Projects() {
  const [disc, setDisc] = useState<Discipline | 'All'>('All');
  const [tag, setTag] = useState<string>('');
  const [open, setOpen] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ images: ProjectImage[]; index: number } | null>(null);
  const tags = useMemo(() => [...new Set(portfolio.projects.flatMap((p) => p.tools))].sort((a, b) => a.localeCompare(b)), []);
  const list = portfolio.projects.filter((p) => (disc === 'All' || p.disciplines.includes(disc)) && (!tag || p.tools.includes(tag)));

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filter projects">
        {(['All', ...DISCIPLINES] as const).map((d) => (
          <button
            key={d}
            onClick={() => setDisc(d)}
            aria-pressed={disc === d}
            className={`rounded-full border px-3 py-1 text-sm transition-colors ${disc === d ? 'border-ink bg-ink text-paper' : 'border-rule text-ink hover:border-ink'}`}
          >
            {d}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-sm text-ink-muted">
          <span>Tool</span>
          <select value={tag} onChange={(e) => setTag(e.target.value)} className="rounded-md border border-rule bg-paper px-2 py-1 text-sm text-ink">
            <option value="">Any</option>
            {tags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="sr-only" aria-live="polite">
        {list.length} {list.length === 1 ? 'project' : 'projects'} shown
      </p>
      {list.length === 0 ? (
        <p className="text-ink-muted">No projects match those filters yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {list.map((p) => (
            <ProjectCard
              key={p.id}
              p={p}
              expanded={open === p.id}
              onToggle={() => setOpen((o) => (o === p.id ? null : p.id))}
              onImage={(index) => setLightbox({ images: p.images, index })}
            />
          ))}
        </ul>
      )}
      {lightbox && <Lightbox images={lightbox.images} index={lightbox.index} onClose={() => setLightbox(null)} />}
    </div>
  );
}
