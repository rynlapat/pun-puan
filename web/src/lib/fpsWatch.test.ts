import { describe, expect, it, vi } from 'vitest';
import { FPS_WINDOW_MS, MIN_FPS, measureFps, tooSlow, type FrameClock } from './fpsWatch';

function fakeClock() {
  let t = 5_000;
  let nextId = 1;
  const queue = new Map<number, (t: number) => void>();
  const clock: FrameClock = {
    raf: (cb) => {
      queue.set(nextId, cb);
      return nextId++;
    },
    cancelRaf: (id) => void queue.delete(id),
    now: () => t,
  };
  function frames(frameMs: number, ms: number): void {
    for (let left = ms; left > 1e-9; left -= frameMs) {
      t += frameMs;
      const due = [...queue.values()];
      queue.clear();
      for (const cb of due) cb(t);
    }
  }
  return { clock, frames, pending: () => queue.size, idle: (ms: number) => void (t += ms) };
}

describe('measureFps', () => {
  it('reports about 60 for a 60 Hz machine after 3 s, once, and then stops asking for frames', () => {
    const c = fakeClock();
    const done = vi.fn();
    measureFps(c.clock, done);
    c.frames(1000 / 60, 2_900);
    expect(done).not.toHaveBeenCalled();
    c.frames(1000 / 60, 200);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done.mock.calls[0]![0]).toBeCloseTo(60, 0);
    expect(tooSlow(done.mock.calls[0]![0])).toBe(false);
    expect(c.pending()).toBe(0);
    c.frames(1000 / 60, 1_000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('reports about 10 for software rendering at 100 ms a frame: too slow', () => {
    const c = fakeClock();
    const done = vi.fn();
    measureFps(c.clock, done);
    c.frames(100, 3_200);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done.mock.calls[0]![0]).toBeCloseTo(10, 0);
    expect(tooSlow(done.mock.calls[0]![0])).toBe(true);
  });

  it('draws the line at 30 frames a second', () => {
    expect(FPS_WINDOW_MS).toBe(3_000);
    expect(MIN_FPS).toBe(30);
    for (const [frameMs, slow] of [[1000 / 30, false], [1000 / 28, true], [1000 / 45, false]] as const) {
      const c = fakeClock();
      const done = vi.fn();
      measureFps(c.clock, done);
      c.frames(frameMs, 3_100);
      expect(done).toHaveBeenCalledTimes(1);
      expect(tooSlow(done.mock.calls[0]![0])).toBe(slow);
    }
    expect(tooSlow(29.9)).toBe(true);
    expect(tooSlow(30)).toBe(false);
  });

  it('times the window from the first frame, so a late first frame is not counted as slowness', () => {
    const c = fakeClock();
    const done = vi.fn();
    measureFps(c.clock, done);
    c.idle(800);
    c.frames(1000 / 60, 3_050);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done.mock.calls[0]![0]).toBeGreaterThan(58);
  });

  it('stop() drops the sample and cancels the pending frame', () => {
    const c = fakeClock();
    const done = vi.fn();
    const stop = measureFps(c.clock, done);
    c.frames(100, 1_000);
    stop();
    expect(c.pending()).toBe(0);
    c.frames(100, 5_000);
    expect(done).not.toHaveBeenCalled();
    stop();
  });

  it('drops the sample as soon as keep() turns false (paused, hidden tab, left the level)', () => {
    const c = fakeClock();
    const done = vi.fn();
    let playing = true;
    measureFps(c.clock, done, { keep: () => playing });
    c.frames(100, 1_000);
    playing = false;
    c.frames(100, 100);
    expect(c.pending()).toBe(0);
    playing = true;
    c.frames(100, 5_000);
    expect(done).not.toHaveBeenCalled();
  });

  it('takes the frame time from the clock when a frame has no timestamp', () => {
    const c = fakeClock();
    const done = vi.fn();
    const clock: FrameClock = { ...c.clock, raf: (cb) => c.clock.raf(() => cb(Number.NaN)) };
    measureFps(clock, done, { windowMs: 1_000 });
    c.frames(50, 1_100);
    expect(done).toHaveBeenCalledTimes(1);
    expect(done.mock.calls[0]![0]).toBeCloseTo(20, 0);
  });
});
