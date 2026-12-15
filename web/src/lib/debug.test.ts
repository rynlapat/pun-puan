import { describe, expect, it } from 'vitest';
import { installDebug, seedFrom, type DebugHooks } from './debug';

describe('seedFrom', () => {
  it('uses ?seed= when it is an integer', () => {
    expect(seedFrom('?seed=7', 123)).toBe(7);
    expect(seedFrom('?debug=1&seed=42', 123)).toBe(42);
    expect(seedFrom('?seed=-3', 123)).toBe(-3);
  });

  it('otherwise falls back to the clock, kept below 2^31 − 1', () => {
    expect(seedFrom('', 2_147_483_650)).toBe(3);
    expect(seedFrom('?seed=abc', 10)).toBe(10);
    expect(seedFrom('?seed=1.5', 10)).toBe(10);
    expect(seedFrom('?seed=1e3', 10)).toBe(10);
    expect(seedFrom('?seed=', 10)).toBe(10);
  });
});

describe('installDebug', () => {
  const hooks: DebugHooks = { state: () => null, renderInfo: () => null, setTimeScale: () => {} };

  it('does nothing without ?debug=1', () => {
    const target: Record<string, unknown> = {};
    expect(installDebug('?debug=0&seed=7', hooks, target)).toBe(false);
    expect(installDebug('', hooks, target)).toBe(false);
    expect(target).not.toHaveProperty('__pp');
  });

  it('exposes the hooks as __pp with ?debug=1', () => {
    const target: Record<string, unknown> = {};
    expect(installDebug('?debug=1&seed=7', hooks, target)).toBe(true);
    expect(target.__pp).toBe(hooks);
  });
});
