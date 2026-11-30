import { useState } from 'react';
import { portfolio } from '../../content/portfolio';

const ENDPOINT = import.meta.env.VITE_FORMSPREE_ENDPOINT as string | undefined;

function CopyEmail() {
  const email = portfolio.profile.email;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = email;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rule bg-paper-2/60 p-3">
      <a href={`mailto:${email}`} className="font-mono text-[0.95rem] text-link underline-offset-4 hover:underline">
        {email}
      </a>
      <button onClick={copy} className="ml-auto rounded-md border border-ink px-3 py-1.5 text-sm font-medium text-ink hover:bg-ink hover:text-paper">
        {copied ? 'Copied!' : 'Copy email'}
      </button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Email address copied to clipboard' : ''}
      </span>
    </div>
  );
}

type FormState = 'idle' | 'sending' | 'sent' | 'error';

function ContactForm({ endpoint }: { endpoint: string }) {
  const [state, setState] = useState<FormState>('idle');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get('_gotcha')) return; // spam honeypot
    const next: Record<string, string> = {};
    const name = String(data.get('name') ?? '').trim();
    const email = String(data.get('email') ?? '').trim();
    const message = String(data.get('message') ?? '').trim();
    if (!name) next.name = 'Please add your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = 'Please enter a valid email address.';
    if (message.length < 10) next.message = 'A few more words, please (10+ characters).';
    setErrors(next);
    if (Object.keys(next).length) {
      (form.querySelector(`[name="${Object.keys(next)[0]}"]`) as HTMLElement | null)?.focus();
      return;
    }
    setState('sending');
    try {
      const res = await fetch(endpoint, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      setState('sent');
      form.reset();
    } catch {
      setState('error');
    }
  };

  if (state === 'sent')
    return (
      <p role="status" className="rounded-xl border border-rule bg-paper-2/60 p-4 text-ink">
        Thanks! Your message is on its way. I’ll reply as soon as I can.
      </p>
    );

  const field = 'mt-1 w-full rounded-md border border-rule bg-paper px-3 py-2 text-ink placeholder:text-ink-muted/70';
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-ink">
          Name
          <input name="name" autoComplete="name" className={field} aria-invalid={!!errors.name} aria-describedby={errors.name ? 'err-name' : undefined} />
          {errors.name && (
            <span id="err-name" className="mt-1 block text-xs text-accent">
              {errors.name}
            </span>
          )}
        </label>
        <label className="block text-sm text-ink">
          Email
          <input name="email" type="email" autoComplete="email" className={field} aria-invalid={!!errors.email} aria-describedby={errors.email ? 'err-email' : undefined} />
          {errors.email && (
            <span id="err-email" className="mt-1 block text-xs text-accent">
              {errors.email}
            </span>
          )}
        </label>
      </div>
      <label className="block text-sm text-ink">
        Message
        <textarea name="message" rows={4} className={field} aria-invalid={!!errors.message} aria-describedby={errors.message ? 'err-msg' : undefined} />
        {errors.message && (
          <span id="err-msg" className="mt-1 block text-xs text-accent">
            {errors.message}
          </span>
        )}
      </label>
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={state === 'sending'} className="rounded-md bg-accent px-4 py-2 font-medium text-accent-ink disabled:opacity-60">
          {state === 'sending' ? 'Sending…' : 'Send message'}
        </button>
        {state === 'error' && (
          <p role="alert" className="text-sm text-accent">
            Something went wrong. Please try again, or email me directly.
          </p>
        )}
      </div>
    </form>
  );
}

export default function Contact() {
  const { linkedinUrl, githubUrl, xUrl, xHandle, email, contactNote } = portfolio.profile;
  return (
    <div className="space-y-6">
      <p className="text-[0.98rem] leading-relaxed text-ink">{contactNote}</p>
      <CopyEmail />
      <div className="flex flex-wrap gap-2">
        {linkedinUrl && (
          <a href={linkedinUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-medium text-paper">
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C21.6 8.65 22 11.3 22 14.7V21h-4v-5.6c0-1.33-.03-3.05-1.86-3.05-1.86 0-2.14 1.45-2.14 2.95V21h-4V9Z" />
            </svg>
            LinkedIn
          </a>
        )}
        {githubUrl && (
          <a href={githubUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-ink px-4 py-2 text-sm font-medium text-ink">
            <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
            </svg>
            GitHub
          </a>
        )}
        {xUrl && (
          <a
            href={xUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={xHandle ? `X (formerly Twitter): @${xHandle}` : 'X (formerly Twitter)'}
            className="inline-flex items-center gap-2 rounded-md border border-ink px-4 py-2 text-sm font-medium text-ink"
          >
            <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
              <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z" />
            </svg>
            {xHandle ? `@${xHandle}` : 'X'}
          </a>
        )}
      </div>
      {ENDPOINT ? (
        <section aria-labelledby="contact-form-h" className="border-t border-rule pt-5">
          <h3 id="contact-form-h" className="mb-3 font-display text-lg font-semibold text-ink">
            Or leave a note
          </h3>
          <ContactForm endpoint={ENDPOINT} />
        </section>
      ) : null}
      <p className="text-sm text-ink-muted">
        Prefer your own mail app?{' '}
        <a className="text-link underline underline-offset-4" href={`mailto:${email}?subject=${encodeURIComponent('Hello from your portfolio')}`}>
          Write an email
        </a>
        .
      </p>
    </div>
  );
}
