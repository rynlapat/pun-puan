import { describe, expect, it } from 'vitest';
import { LEVELS, type IngredientId, type LevelDef } from '../catalogue';
import type { Customer, SimConfig, SimState } from '../sim-types';
import { autoplay } from './autoplay';

const STARTERS: readonly IngredientId[] = ['banana', 'strawberry', 'mango', 'milk', 'ice'];
const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

const config = (level: LevelDef, over: Partial<SimConfig> = {}): SimConfig =>
  ({ level, ingredients: STARTERS, blendMs: 1500, blenders: 1, patienceBonus: 0, ...over });
const sloppy = (c: Customer): boolean => c.id % 2 === 1;
const counters = (s: SimState) =>
  ({ coins: s.coins, tips: s.tips, served: s.served, wrong: s.wrong, timedOut: s.timedOut, nextId: s.nextId });

describe('autoplay', () => {
  it('plays a level to the end, the same way every time for a seed', () => {
    const a = autoplay(config(LEVELS[0]!), 1, { tapMs: 250 });
    const b = autoplay(config(LEVELS[0]!), 1, { tapMs: 250 });
    expect(a.status).toBe('ended');
    expect(a.timeMs).toBeGreaterThanOrEqual(120000);
    expect(a).toEqual(b);
    expect(counters(autoplay(config(LEVELS[0]!), 2, { tapMs: 250 }))).not.toEqual(counters(a));
  });

  it('serves customers and never makes a wrong order', () => {
    const s = autoplay(config(LEVELS[4]!), 3, { tapMs: 250 });
    expect(s.served).toBeGreaterThan(5);
    expect(s.wrong).toBe(0);
    expect(s.coins).toBeGreaterThan(0);
  });

  it('never serves a skipped customer', () => {
    const none = autoplay(config(LEVELS[0]!), 1, { tapMs: 250, skip: () => true });
    expect(none).toMatchObject({ served: 0, coins: 0, wrong: 0 });
    expect(none.timedOut).toBeGreaterThan(0);

    const half = autoplay(config(LEVELS[0]!), 1, { tapMs: 250, skip: sloppy });
    expect(half.served).toBeGreaterThan(0);
    expect(half.timedOut).toBeGreaterThan(0);
  });

  it('uses blender 0 only, so a second blender changes nothing', () => {
    for (const seed of [1, 2, 3]) {
      const one = autoplay(config(LEVELS[7]!), seed, { tapMs: 250 });
      const two = autoplay(config(LEVELS[7]!, { blenders: 2 }), seed, { tapMs: 250 });
      expect(counters(two)).toEqual(counters(one));
    }
  });

  it('spends tapMs per ingredient, then the blend, then one more tap before serving', () => {
    const quick: LevelDef = { ...LEVELS[0]!, spawnMinSec: 1, spawnMaxSec: 1 };
    for (const seed of [1, 2, 3]) {
      expect(autoplay(config({ ...quick, durationSec: 5.4 }), seed, { tapMs: 250 }).served).toBe(1);
      expect(autoplay(config({ ...quick, durationSec: 5.6 }), seed, { tapMs: 250 }).served).toBe(2);
    }
  });

  it('serves the customer with the least patience left first', () => {
    const regulars: LevelDef = { ...LEVELS[0]!, rankWeights: [0, 100, 0, 0, 0, 0], maxCustomers: 3, spawnMinSec: 1, spawnMaxSec: 1 };
    for (const seed of [1, 2, 3]) {
      const s = autoplay(config(regulars), seed, { tapMs: 2000 });
      expect(s.served).toBeGreaterThan(10);
      expect(s.timedOut).toBe(0);
    }
  });

  it('trashes the jar of a customer who left, so the next order starts from an empty jar', () => {
    const mixed: LevelDef = { ...LEVELS[0]!, rankWeights: [50, 0, 0, 0, 0, 50] };
    for (const blenders of [1, 2] as const) {
      for (const seed of [1, 2, 3]) {
        const s = autoplay(config(mixed, { blenders }), seed, { tapMs: 3000 });
        expect(s.timedOut).toBeGreaterThan(0);
        expect(s.served).toBeGreaterThan(0);
        expect(s.wrong).toBe(0);
      }
    }
  });

  it('finishes with instant taps and an upgraded shop', () => {
    const s = autoplay(config(LEVELS[14]!, { blendMs: 800, blenders: 2, patienceBonus: 0.3 }), 4, { tapMs: 0 });
    expect(s.status).toBe('ended');
    expect(s.served).toBeGreaterThan(0);
    expect(s.wrong).toBe(0);
  });

  it('finishes even when no order can be made', () => {
    const s = autoplay(config(LEVELS[0]!, { ingredients: [] }), 1, { tapMs: 0 });
    expect(s.status).toBe('ended');
    expect(s.coins).toBe(0);
  });
});

const means = new Map<string, number>();
function meanCoins(level: LevelDef, bot: 'ideal' | 'sloppy'): number {
  const key = `${level.id}:${bot}`;
  let m = means.get(key);
  if (m === undefined) {
    const skip = bot === 'sloppy' ? sloppy : undefined;
    const total = SEEDS.reduce((sum, seed) => sum + autoplay(config(level), seed, { tapMs: 250, skip }).coins, 0);
    m = total / SEEDS.length;
    means.set(key, m);
  }
  return m;
}

describe.each(LEVELS.map((l) => [l.id, l] as const))('balance: level %i', (_id, level) => {
  it('an ideal bot (taps every 250 ms) earns 3 stars on average', () => {
    expect(meanCoins(level, 'ideal')).toBeGreaterThanOrEqual(level.targets[2]);
  });

  it('a sloppy bot (ignores every other customer) does not', () => {
    expect(meanCoins(level, 'sloppy')).toBeLessThan(level.targets[2]);
  });

  it('3 stars is not trivially low (ideal < 2.5 × target)', () => {
    expect(meanCoins(level, 'ideal')).toBeLessThan(level.targets[2] * 2.5);
  });
});
