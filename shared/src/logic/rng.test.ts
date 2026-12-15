import { describe, expect, it } from 'vitest';
import { mulberry32 } from './rng';

describe('mulberry32', () => {
  it('produces the reference sequence for seed 1', () => {
    const rng = mulberry32(1);
    expect([rng(), rng(), rng()]).toEqual([0.6270739405881613, 0.002735721180215478, 0.5274470399599522]);
  });

  it('produces the reference first value for seed 42', () => {
    expect(mulberry32(42)()).toBe(0.6011037519201636);
  });

  it('repeats the same sequence for the same seed, even when two generators interleave', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < 100; i++) {
      xs.push(a());
      ys.push(b());
    }
    expect(xs).toEqual(ys);
  });

  it('stays within [0, 1)', () => {
    const rng = mulberry32(123);
    for (let i = 0; i < 10000; i++) {
      const x = rng();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });
});
