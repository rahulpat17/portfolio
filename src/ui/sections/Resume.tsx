import { useState } from 'react';
import { portfolio } from '../../content/portfolio';

export default function Resume() {
  const { resumePdf, portfolioUrl, githubUrl, githubHandle, name } = portfolio.profile;
  const repos = portfolio.repos;
  const [showPreview] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 640);
  const fileName = `${name.replace(/\s+/g, '_')}_Resume.pdf`;

  return (
    <div className="space-y-7">
      <section aria-labelledby="res-h">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h3 id="res-h" className="mr-auto font-display text-lg font-semibold text-ink">
            Resume
          </h3>
          <a href={resumePdf} download={fileName} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-accent-ink">
            Download PDF
          </a>
          <a href={resumePdf} target="_blank" rel="noreferrer" className="rounded-md border border-ink px-4 py-2 text-sm font-medium text-ink">
            Open in new tab ↗
          </a>
        </div>
        {showPreview ? (
          <object data={`${resumePdf}#view=FitH&toolbar=0`} type="application/pdf" className="h-[60vh] w-full rounded-lg border border-rule bg-white" aria-label={`${name}’s resume (PDF preview)`}>
            <p className="p-4 text-ink">
              Your browser can’t preview PDFs here.{' '}
              <a href={resumePdf} className="text-link underline">
                Open the resume
              </a>
              .
            </p>
          </object>
        ) : (
          <p className="text-sm text-ink-muted">Tap “Open in new tab” to view the resume.</p>
        )}
      </section>

      {portfolioUrl && (
        <section aria-labelledby="port-h" className="rounded-xl border border-rule bg-paper-2/60 p-4">
          <h3 id="port-h" className="font-display text-lg font-semibold text-ink">
            Engineering portfolio
          </h3>
          <p className="mt-1 text-sm text-ink-muted">Drawings, renders and photos from projects and co-op terms.</p>
          <a href={portfolioUrl} target="_blank" rel="noreferrer" className="mt-3 inline-block rounded-md border border-ink px-4 py-2 text-sm font-medium text-ink">
            View portfolio ↗
          </a>
        </section>
      )}

      {(githubUrl || repos.length > 0) && (
        <section aria-labelledby="gh-h" className="rounded-xl border border-rule p-4">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id="gh-h" className="mr-auto font-display text-lg font-semibold text-ink">
              GitHub{githubHandle ? ` · @${githubHandle}` : ''}
            </h3>
            {githubUrl && (
              <a href={githubUrl} target="_blank" rel="noreferrer" className="rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-paper">
                View profile ↗
              </a>
            )}
          </div>
          {repos.length > 0 && (
            <ul className="mt-3 grid gap-3 sm:grid-cols-2">
              {repos.map((r) => (
                <li key={r.url}>
                  <a href={r.url} target="_blank" rel="noreferrer" className="block h-full rounded-lg border border-rule p-3 hover:border-ink">
                    <p className="font-mono text-sm font-semibold text-link">{r.name}</p>
                    <p className="mt-1 text-sm text-ink">{r.description}</p>
                    {r.language && <p className="mt-2 font-mono text-xs text-ink-muted">{r.language}</p>}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
