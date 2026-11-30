/**
 * Hash routing for deep links: #/experience, #/projects, #/about, #/contact, #/resume.
 * Opening a panel pushes a history entry; browser Back closes it, Forward re-opens it.
 */
import type { SectionId } from '../content/portfolio';
import { SECTIONS } from '../content/sections';
import { closePanel, openDeepLink } from './sequence';
import { useStore } from './store';

const VALID = new Set<string>(SECTIONS.map((s) => s.id));

export function parseHash(hash: string): SectionId | null {
  const m = /^#\/([a-z]+)\/?$/.exec(hash);
  return m && VALID.has(m[1]) ? (m[1] as SectionId) : null;
}

let pushedByUs = false;
let pending: SectionId | null = null;
let started = false;

function onNavigate() {
  const sec = parseHash(location.hash);
  const { machine } = useStore.getState();
  if (sec) {
    if (machine.state === 'panelOpen' && machine.target?.section === sec) return;
    if (machine.state === 'idle') openDeepLink(sec);
    else if (machine.state === 'panelOpen') {
      pending = sec;
      closePanel();
    } else pending = sec;
  } else if (machine.state === 'panelOpen') {
    pushedByUs = false;
    closePanel();
  }
}

export function startRouter() {
  if (started) return;
  started = true;
  window.addEventListener('popstate', onNavigate);
  window.addEventListener('hashchange', onNavigate);

  useStore.subscribe((s, prev) => {
    const now = s.machine;
    const was = prev.machine;
    if (now.state === was.state && now.target === was.target) return;

    if (now.state === 'panelOpen' && now.target?.section) {
      const sec = now.target.section;
      if (parseHash(location.hash) !== sec) {
        history.pushState(null, '', `#/${sec}`);
        pushedByUs = true;
      }
    }

    if (was.state === 'panelOpen' && now.state !== 'panelOpen') {
      if (parseHash(location.hash)) {
        if (pushedByUs) history.back();
        else history.replaceState(null, '', location.pathname + location.search);
      }
      pushedByUs = false;
    }

    if (now.state === 'idle' && pending) {
      const p = pending;
      pending = null;
      // Only honour it if the URL still points there.
      if (parseHash(location.hash) === p) openDeepLink(p);
    }
  });
}

/** Called once the scene (or fallback) is ready: opens the panel named by the initial URL. */
export function handleInitialRoute() {
  const sec = parseHash(location.hash);
  if (sec) openDeepLink(sec);
}
