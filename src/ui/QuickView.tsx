/** Plain, printable, animation-free version of the whole portfolio. Works without WebGL (and without JS once prerendered). */
import { aboutIsEmpty, portfolio, resumeSkills } from '../content/portfolio';

const BASE = import.meta.env.BASE_URL;

export function QuickView({ embedded = false }: { embedded?: boolean }) {
  const { profile, experience, projects, about, repos } = portfolio;
  const showAbout = !aboutIsEmpty();
  return (
    <div className="quick-root min-h-full">
      <a href="#main" className="sr-only-focusable fixed left-3 top-3 z-50 rounded bg-ink px-3 py-2 text-paper">
        Skip to content
      </a>
      <header className="border-b border-rule">
        <div className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
          <div className="no-print mb-6 flex flex-wrap gap-3 text-sm">
            {!embedded && (
              <a href={BASE} className="text-link underline underline-offset-4">
                ← Back to the lake
              </a>
            )}
            <button type="button" onClick={() => window.print()} className="text-link underline underline-offset-4">
              Print / save as PDF
            </button>
          </div>
          <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">{profile.name}</h1>
          <p className="mt-2 text-lg text-ink-muted">
            {profile.discipline} · {profile.university} · Class of {profile.gradYear}
          </p>
          <p className="mt-4 max-w-2xl leading-relaxed">{profile.summary}</p>
          <ul className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li>
              <a className="text-link underline underline-offset-4" href={`mailto:${profile.email}`}>
                {profile.email}
              </a>
            </li>
            {profile.linkedinUrl && (
              <li>
                <a className="text-link underline underline-offset-4" href={profile.linkedinUrl}>
                  LinkedIn
                </a>
              </li>
            )}
            {profile.githubUrl && (
              <li>
                <a className="text-link underline underline-offset-4" href={profile.githubUrl}>
                  GitHub
                </a>
              </li>
            )}
            {profile.xUrl && (
              <li>
                <a className="text-link underline underline-offset-4" href={profile.xUrl}>
                  X {profile.xHandle ? `@${profile.xHandle}` : ''}
                </a>
              </li>
            )}
            <li>
              <a className="text-link underline underline-offset-4" href={profile.resumePdf} download>
                Resume (PDF)
              </a>
            </li>
            {profile.portfolioUrl && (
              <li>
                <a className="text-link underline underline-offset-4" href={profile.portfolioUrl}>
                  Portfolio
                </a>
              </li>
            )}
          </ul>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-3xl space-y-14 px-5 py-12">
        {showAbout && (
          <section aria-labelledby="q-about">
            <h2 id="q-about" className="mb-4 font-display text-2xl font-semibold">
              About
            </h2>
            <div className="space-y-3 leading-relaxed">
              {about.bio.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {about.interests.length > 0 && <p className="text-ink-muted">Interests: {about.interests.join(' · ')}</p>}
            </div>
          </section>
        )}

        <section aria-labelledby="q-exp">
          <h2 id="q-exp" className="mb-6 font-display text-2xl font-semibold">
            Experience
          </h2>
          <ol className="space-y-8">
            {experience.map((x) => (
              <li key={x.org + x.start}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="text-lg font-semibold">{x.role}</h3>
                  <p className="font-mono text-xs text-ink-muted">
                    {x.start} – {x.end}
                  </p>
                </div>
                <p className="text-sm text-ink-muted">
                  {x.org} · {x.location}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-5 leading-relaxed">
                  {x.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
                <p className="mt-2 font-mono text-xs text-ink-muted">{x.tags.join(' · ')}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="q-proj">
          <h2 id="q-proj" className="mb-6 font-display text-2xl font-semibold">
            Projects
          </h2>
          <ul className="space-y-10">
            {projects.map((p) => (
              <li key={p.id} className="grid gap-4 sm:grid-cols-[180px_1fr]">
                {p.images[0] ? (
                  <img src={p.images[0].src} alt={p.images[0].alt} loading="lazy" decoding="async" width={180} height={120} className="h-[120px] w-full rounded-md border border-rule object-cover sm:w-[180px]" />
                ) : (
                  <div aria-hidden className="hidden sm:block" />
                )}
                <div>
                  <h3 className="text-lg font-semibold">
                    {p.title}
                    {p.status && <span className="ml-2 align-middle text-xs font-semibold uppercase tracking-wide text-accent">{p.status}</span>}
                  </h3>
                  <p className="font-mono text-xs text-ink-muted">
                    {p.context} · {p.date}
                  </p>
                  <p className="mt-2 leading-relaxed">{p.hook}</p>
                  {p.problem && (
                    <p className="mt-1 leading-relaxed">
                      <strong>Problem.</strong> {p.problem}
                    </p>
                  )}
                  <p className="mt-1 leading-relaxed">
                    <strong>Approach.</strong> {p.approach}
                  </p>
                  {p.result && (
                    <p className="mt-1 leading-relaxed">
                      <strong>Result.</strong> {p.result}
                    </p>
                  )}
                  <p className="mt-2 font-mono text-xs text-ink-muted">{p.tools.join(' · ')}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="q-skills">
          <h2 id="q-skills" className="mb-4 font-display text-2xl font-semibold">
            Technical skills
          </h2>
          <dl className="space-y-3">
            {resumeSkills.map((g) => (
              <div key={g.category}>
                <dt className="font-semibold">{g.category}</dt>
                <dd className="text-ink-muted">{g.items.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </section>

        {repos.length > 0 && (
          <section aria-labelledby="q-gh">
            <h2 id="q-gh" className="mb-4 font-display text-2xl font-semibold">
              Selected repositories
            </h2>
            <ul className="space-y-2">
              {repos.map((r) => (
                <li key={r.url}>
                  <a className="font-mono text-link underline" href={r.url}>
                    {r.name}
                  </a>{' '}
                  · {r.description}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <footer className="border-t border-rule">
        <p className="mx-auto max-w-3xl px-5 py-8 text-sm text-ink-muted">
          © {new Date().getFullYear()} {profile.name}. Built as an interactive fishing scene on a northern Ontario lake.
        </p>
      </footer>
    </div>
  );
}
