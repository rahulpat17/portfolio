import { portfolio } from '../../content/portfolio';

export default function Experience() {
  return (
    <ol className="relative ml-1 space-y-8 border-l border-rule pl-6">
      {portfolio.experience.map((x) => (
        <li key={`${x.org}-${x.start}`} className="relative">
          <span aria-hidden className="absolute -left-[31px] top-1.5 h-3 w-3 rounded-full border-2 border-paper bg-accent ring-1 ring-rule" />
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h3 className="font-display text-xl font-semibold leading-snug text-ink">{x.role}</h3>
            <p className="font-mono text-xs text-ink-muted">
              <time>{x.start}</time> – <time>{x.end}</time>
            </p>
          </div>
          <p className="mt-0.5 text-sm text-ink-muted">
            <span className="font-medium text-ink">{x.org}</span> · {x.location}
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-[0.95rem] leading-relaxed text-ink marker:text-ink-muted">
            {x.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tools and skills">
            {x.tags.map((t) => (
              <li key={t} className="chip">
                {t}
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
