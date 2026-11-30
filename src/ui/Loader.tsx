import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../state/store';

export function Loader() {
  const ready = useStore((s) => s.sceneReady);
  const progress = useStore((s) => s.loadProgress);
  const pct = Math.round(progress * 100);
  return (
    <AnimatePresence>
      {!ready && (
        <motion.div
          key="loader"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#0f1d22] text-[#ece7da]"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: 'easeInOut' } }}
          role="status"
          aria-live="polite"
        >
          <svg width="64" height="96" viewBox="0 0 64 96" aria-hidden style={{ animation: 'loader-bob 2.2s ease-in-out infinite' }}>
            <path d="M32 0v30" stroke="#ece7da" strokeWidth="1.2" opacity="0.6" />
            <ellipse cx="32" cy="44" rx="11" ry="14" fill="#e9e3d3" />
            <path d="M21 44h22" stroke="#a8322a" strokeWidth="9" />
            <path d="M32 58v14a8 8 0 0 1-16 0" stroke="#c9c3b5" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          </svg>
          <p className="mt-6 font-display text-2xl italic">Rigging the line…</p>
          <div className="mt-5 h-1.5 w-56 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Loading the lake" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <motion.div className="h-full rounded-full bg-[#e9b872]" animate={{ width: `${Math.max(pct, 4)}%` }} transition={{ ease: 'easeOut', duration: 0.4 }} />
          </div>
          <p className="mt-3 font-mono text-xs opacity-70">{pct}%</p>
          <a href={`${import.meta.env.BASE_URL}quick/`} className="mt-8 text-sm underline underline-offset-4 opacity-80 hover:opacity-100">
            In a hurry? Open the Quick View
          </a>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
