
export const FPS_WINDOW_MS = 3000;
export const MIN_FPS = 30;

export interface FrameClock {
  raf: (cb: (t: number) => void) => number;
  cancelRaf: (id: number) => void;
  now: () => number;
}

export interface FpsWatchOpts {
  windowMs?: number;
  keep?: () => boolean;
}

export function measureFps(clock: FrameClock, done: (fps: number) => void, opts: FpsWatchOpts = {}): () => void {
  const windowMs = opts.windowMs ?? FPS_WINDOW_MS;
  let start: number | null = null;
  let frames = 0;
  let id: number | null = null;

  function tick(t: number): void {
    id = null;
    if (opts.keep && !opts.keep()) return;
    const now = Number.isFinite(t) ? t : clock.now();
    if (start === null) start = now;
    else frames++;
    const elapsed = now - start;
    if (elapsed >= windowMs) {
      done((frames * 1000) / elapsed);
      return;
    }
    id = clock.raf(tick);
  }

  id = clock.raf(tick);
  return () => {
    if (id !== null) clock.cancelRaf(id);
    id = null;
  };
}

export const tooSlow = (fps: number): boolean => fps < MIN_FPS;
