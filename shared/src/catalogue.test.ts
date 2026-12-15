import { describe, expect, it } from 'vitest';
import {
  INGREDIENTS, LEVELS, MAX_LEVEL, RANKS, SHOP_ITEMS, SKINS, STARTER_ITEMS,
  isItemId, starsFor, unlockedLevel,
  type DecorId, type EquipmentId, type ItemKind, type SkinId,
} from './catalogue';
import { COUNTRY_CODES, flagEmoji, isCountry } from './countries';

const DECOR_IDS = Object.keys({
  plant: 1, balloons: 1, menu_board: 1, lamp: 1, fruit_shelf: 1, neon_sign: 1, lucky_cat: 1, aquarium: 1,
} satisfies Record<DecorId, 1>);
const EQUIPMENT_IDS = Object.keys({
  blender_speed_1: 1, blender_speed_2: 1, second_blender: 1, bell_1: 1, bell_2: 1,
} satisfies Record<EquipmentId, 1>);
const SKIN_IDS = Object.keys({ cafe: 1, beach: 1, japan: 1, neon: 1 } satisfies Record<SkinId, 1>);

const PREFIX: Record<ItemKind, string> = { ingredient: 'ing:', equipment: 'equip:', decor: 'decor:', skin: 'skin:' };
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const unique = (xs: readonly string[]) => new Set(xs).size === xs.length;

describe('ingredients and ranks', () => {
  it('has 15 ingredients with unique ids', () => {
    expect(INGREDIENTS).toHaveLength(15);
    expect(unique(INGREDIENTS.map((i) => i.id))).toBe(true);
  });

  it('has exactly the 5 starters', () => {
    expect(INGREDIENTS.filter((i) => i.starter).map((i) => i.id)).toEqual(['banana', 'strawberry', 'mango', 'milk', 'ice']);
  });

  it('has 6 ranks', () => {
    expect(RANKS.map((r) => r.id)).toEqual(['student', 'regular', 'office', 'premium', 'vip', 'celebrity']);
  });
});

describe('levels', () => {
  it('has 15 levels with ids 1..15', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(MAX_LEVEL).toBe(15);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))('level %i is well formed', (_id, l) => {
    expect(l.rankWeights).toHaveLength(6);
    expect(sum(l.rankWeights)).toBe(100);
    expect(l.targets[0]).toBeLessThan(l.targets[1]);
    expect(l.targets[1]).toBeLessThan(l.targets[2]);
    expect(l.itemsMin).toBeLessThanOrEqual(l.itemsMax);
    expect(l.spawnMinSec).toBeLessThanOrEqual(l.spawnMaxSec);
    expect(l.rankWeights[5]).toBeLessThanOrEqual(6);
  });

  it('level 1 only has students and regulars', () => {
    const [student, regular, ...rest] = LEVELS[0]!.rankWeights;
    expect(student + regular).toBe(100);
    expect(rest.every((w) => w === 0)).toBe(true);
  });

  it('starsFor counts the targets reached', () => {
    const l1 = LEVELS[0]!;
    expect(starsFor(l1, 44)).toBe(0);
    expect(starsFor(l1, 45)).toBe(1);
    expect(starsFor(l1, 84)).toBe(2);
    expect(starsFor(l1, 85)).toBe(3);
    expect(starsFor(l1, 100000)).toBe(3);
  });

  it('unlockedLevel is the next level, capped at 15', () => {
    expect(unlockedLevel(0)).toBe(1);
    expect(unlockedLevel(14)).toBe(15);
    expect(unlockedLevel(15)).toBe(15);
  });
});

describe('shop items', () => {
  const ids = SHOP_ITEMS.map((i) => i.id);

  it('has unique ids whose prefix matches the kind', () => {
    expect(unique(ids)).toBe(true);
    for (const item of SHOP_ITEMS) expect(item.id.startsWith(PREFIX[item.kind]), item.id).toBe(true);
  });

  it('only requires items that exist in the shop', () => {
    for (const item of SHOP_ITEMS) {
      if (item.requiresItem !== null) expect(ids, item.id).toContain(item.requiresItem);
    }
  });

  it('gives at least as many points as the price', () => {
    for (const item of SHOP_ITEMS) expect(item.points, item.id).toBeGreaterThanOrEqual(item.price);
  });

  it('never sells a starter item', () => {
    for (const id of STARTER_ITEMS) expect(ids).not.toContain(id);
  });

  it('sells every non-starter ingredient, decor, equipment and non-cafe skin', () => {
    const expected = [
      ...INGREDIENTS.filter((i) => !i.starter).map((i) => `ing:${i.id}`),
      ...DECOR_IDS.map((d) => `decor:${d}`),
      ...EQUIPMENT_IDS.map((e) => `equip:${e}`),
      ...SKIN_IDS.filter((s) => s !== 'cafe').map((s) => `skin:${s}`),
    ];
    expect([...ids].sort()).toEqual([...expected].sort());
  });

  it('lists every skin once, cafe first', () => {
    expect(SKINS.map((s) => s.id)).toEqual(SKIN_IDS);
  });

  it('isItemId accepts catalogue ids only', () => {
    expect(isItemId('decor:plant')).toBe(true);
    expect(isItemId('skin:cafe')).toBe(true);
    expect(isItemId('decor:sofa')).toBe(false);
    expect(isItemId(5)).toBe(false);
  });
});

describe('countries', () => {
  it('has the 249 ISO codes, unique and upper case', () => {
    expect(COUNTRY_CODES).toHaveLength(249);
    expect(COUNTRY_CODES.every((c) => /^[A-Z]{2}$/.test(c))).toBe(true);
    expect(unique(COUNTRY_CODES)).toBe(true);
  });

  it('isCountry accepts known upper-case codes only', () => {
    expect(isCountry('TH')).toBe(true);
    expect(isCountry('XX')).toBe(false);
    expect(isCountry('th')).toBe(false);
    expect(isCountry(1)).toBe(false);
  });

  it('flagEmoji builds the regional-indicator pair', () => {
    expect(flagEmoji('TH')).toBe('🇹🇭');
  });
});
