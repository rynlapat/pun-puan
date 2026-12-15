import { describe, expect, it } from 'vitest';
import { ALL_ITEM_IDS, INGREDIENTS, LEVELS, RANKS, SIM, STARTER_ITEMS, type LevelDef } from '../catalogue';
import type { SimConfig } from '../sim-types';
import { autoplay } from './autoplay';
import { equipmentStats, maxPlausibleCoins, ownedIngredients } from './economy';

const PROFILES: Record<string, readonly string[]> = { starter: STARTER_ITEMS, 'all items': ALL_ITEM_IDS };
const SEEDS = Array.from({ length: 20 }, (_, i) => i + 1);

function configFor(level: LevelDef, owned: readonly string[]): SimConfig {
  const { blendMs, blenders, patienceBonus } = equipmentStats(owned);
  return { level, ingredients: ownedIngredients(owned), blendMs, blenders, patienceBonus };
}

function analyticBound(level: LevelDef, owned: readonly string[]): number {
  const { blendMs, blenders } = equipmentStats(owned);
  const durationMs = level.durationSec * 1000;
  const customers = Math.ceil((durationMs - SIM.firstSpawnMs) / (level.spawnMinSec * 1000));
  const drinks = blenders * (Math.ceil(durationMs / blendMs) - 1);
  const bestValue = Math.max(...ownedIngredients(owned).map((id) => INGREDIENTS.find((i) => i.id === id)!.value));
  const bestMult = Math.max(...RANKS.filter((_, i) => level.rankWeights[i]! > 0).map((r) => r.payMult));
  const pay = Math.round(level.itemsMax * bestValue * bestMult);
  return Math.min(customers, drinks) * (pay + Math.floor(pay * SIM.tipMax));
}

describe('coin cap (maxPlausibleCoins) is never below legitimate play', () => {
  for (const level of LEVELS) {
    for (const [name, owned] of Object.entries(PROFILES)) {
      it(`level ${level.id}, ${name}: the analytic bound fits under the cap`, () => {
        expect(analyticBound(level, owned)).toBeLessThanOrEqual(maxPlausibleCoins(level, owned));
      });

      it(`level ${level.id}, ${name}: autoplay with instant taps, seeds 1..20, stays under both`, () => {
        const config = configFor(level, owned);
        const cap = maxPlausibleCoins(level, owned);
        const bound = analyticBound(level, owned);
        for (const seed of SEEDS) {
          const end = autoplay(config, seed, { tapMs: 0 });
          expect(end.status).toBe('ended');
          expect(end.served).toBeGreaterThan(0);
          expect(end.coins, `seed ${seed}`).toBeLessThanOrEqual(bound);
          expect(end.coins, `seed ${seed}`).toBeLessThanOrEqual(cap);
        }
      });
    }
  }
});
