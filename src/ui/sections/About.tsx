import { aboutIsEmpty, portfolio } from '../../content/portfolio';

export default function About() {
  const a = portfolio.about;

  if (aboutIsEmpty()) {
    return (
      <div className="rounded-xl border border-dashed border-rule px-6 py-10 text-center">
        <p className="font-display text-xl text-ink">This page of the field journal is still being written.</p>
        <p className="mx-auto mt-2 max-w-md text-ink-muted">
          Check back soon. In the meantime, the Experience and Projects pages have plenty to read.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {(a.portrait || a.bio.length > 0) && (
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {a.portrait && <img src={a.portrait.src} alt={a.portrait.alt} className="h-40 w-40 shrink-0 rounded-xl object-cover shadow-md" loading="lazy" />}
          <div className="space-y-3 text-[0.98rem] leading-relaxed text-ink">
            {a.bio.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </div>
      )}

      {a.education.length > 0 && (
        <section aria-labelledby="about-edu">
          <h3 id="about-edu" className="mb-3 font-display text-lg font-semibold text-ink">
            Education
          </h3>
          <ul className="space-y-4">
            {a.education.map((e) => (
              <li key={e.school + e.degree}>
                <p className="font-medium text-ink">{e.degree}</p>
                <p className="text-sm text-ink-muted">
                  {e.school}
                  {e.location ? ` · ${e.location}` : ''} · {e.dates}
                </p>
                {e.honours?.map((h) => (
                  <p key={h} className="text-sm text-ink">
                    {h}
                  </p>
                ))}
                {e.coursework && e.coursework.length > 0 && (
                  <p className="mt-1 text-sm text-ink">
                    <span className="text-ink-muted">Relevant coursework: </span>
                    {e.coursework.join(', ')}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {a.skills.length > 0 && (
        <section aria-labelledby="about-skills">
          <h3 id="about-skills" className="mb-3 font-display text-lg font-semibold text-ink">
            Skills
          </h3>
          <dl className="grid gap-4 sm:grid-cols-2">
            {a.skills.map((g) => (
              <div key={g.category}>
                <dt className="mb-1.5 text-sm font-semibold text-ink">{g.category}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {g.items.map((i) => (
                    <span key={i} className="chip">
                      {i}
                    </span>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {a.interests.length > 0 && (
        <section aria-labelledby="about-int">
          <h3 id="about-int" className="mb-2 font-display text-lg font-semibold text-ink">
            Off the clock
          </h3>
          <p className="text-ink">{a.interests.join(' · ')}</p>
        </section>
      )}
    </div>
  );
}
