/**
 * A single animation clock shared by the catch sequence and the 3D scene.
 *
 * - Advances with requestAnimationFrame, so it pauses automatically when the tab is hidden.
 * - Frame delta is clamped (MAX_DT), so nothing teleports when the tab regains focus.
 * - `wait()` returns cancellable promises resolved on clock time, which is what the
 *   catch sequence awaits between phases.
 */

export const MAX_DT = 1 / 20;

interface Waiter {
  at: number;
  resolve: () => void;
  reject: (e: unknown) => void;
  signal?: AbortSignal;
  onAbort?: () => void;
}

export class AbortError extends Error {
  constructor() {
    super('aborted');
    this.name = 'AbortError';
  }
}

class Clock {
  /** Clock time in seconds (only advances while the page is visible). */
  now = 0;
  /** Last clamped frame delta. */
  dt = 0;
  private waiters: Waiter[] = [];
  private listeners = new Set<(dt: number, now: number) => void>();
  private raf = 0;
  private last = -1;

  start() {
    if (this.raf || typeof requestAnimationFrame === 'undefined') return;
    const loop = (t: number) => {
      const ms = this.last < 0 ? 16 : t - this.last;
      this.last = t;
      this.advance(ms / 1000);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    // When the tab becomes visible again, restart delta measurement so the first frame is tiny.
    document.addEventListener('visibilitychange', () => {
      this.last = -1;
    });
  }

  /** Advance by a raw delta (clamped). Exposed for tests. */
  advance(rawDt: number) {
    const dt = Math.min(Math.max(rawDt, 0), MAX_DT);
    this.dt = dt;
    this.now += dt;
    if (this.waiters.length) {
      const due = this.waiters.filter((w) => w.at <= this.now + 1e-9);
      if (due.length) {
        this.waiters = this.waiters.filter((w) => w.at > this.now + 1e-9);
        for (const w of due) {
          w.signal?.removeEventListener('abort', w.onAbort!);
          w.resolve();
        }
      }
    }
    for (const l of this.listeners) l(dt, this.now);
  }

  subscribe(fn: (dt: number, now: number) => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** Resolve after `seconds` of clock time; rejects with AbortError if the signal aborts. */
  wait(seconds: number, signal?: AbortSignal): Promise<void> {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new AbortError());
      if (seconds <= 0) return resolve();
      const w: Waiter = { at: this.now + seconds, resolve, reject, signal };
      if (signal) {
        w.onAbort = () => {
          this.waiters = this.waiters.filter((x) => x !== w);
          reject(new AbortError());
        };
        signal.addEventListener('abort', w.onAbort, { once: true });
      }
      this.waiters.push(w);
    });
  }

  /** For tests: clear pending waiters and reset time. */
  reset() {
    this.waiters = [];
    this.now = 0;
  }
}

export const clock = new Clock();
