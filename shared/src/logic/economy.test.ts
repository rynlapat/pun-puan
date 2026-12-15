import { describe, expect, it } from 'vitest';
import { ALL_ITEM_IDS, LEVELS, STARTER_ITEMS } from '../catalogue';
import { checkPurchase, equipmentStats, maxPlausibleCoins, ownedIngredients } from './economy';

const S = [...STARTER_ITEMS];
describe('equipmentStats', () => {
  it('tiers', () => {
    expect(equipmentStats(S)).toEqual({ blendMs: 1500, blenders: 1, patienceBonus: 0 });
    expect(equipmentStats([...S, 'equip:blender_speed_1']).blendMs).toBe(1100);
    expect(equipmentStats([...S, 'equip:blender_speed_1', 'equip:blender_speed_2']).blendMs).toBe(800);
    expect(equipmentStats([...S, 'equip:second_blender']).blenders).toBe(2);
    expect(equipmentStats([...S, 'equip:bell_1']).patienceBonus).toBe(0.15);
    expect(equipmentStats([...S, 'equip:bell_1', 'equip:bell_2']).patienceBonus).toBe(0.3);
  });
});
describe('ownedIngredients', () => {
  it('starter', () => expect(ownedIngredients(S)).toEqual(['banana', 'strawberry', 'mango', 'milk', 'ice']));
});
describe('maxPlausibleCoins', () => {
  it('known values', () => {
    expect(maxPlausibleCoins(LEVELS[0]!, S)).toBe(231);
    expect(maxPlausibleCoins(LEVELS[14]!, ALL_ITEM_IDS)).toBe(7358);
  });
});
describe('checkPurchase', () => {
  const p = { coins: 1000, owned: S, highestCleared: 0 };
  it('order of checks', () => {
    expect(checkPurchase(p, 'ing:blueberry')).toEqual({ ok: false, error: 'requirement_missing' });
    expect(checkPurchase({ ...p, highestCleared: 1 }, 'ing:blueberry').ok).toBe(true);
    expect(checkPurchase({ ...p, highestCleared: 1, coins: 100 }, 'ing:blueberry')).toEqual({ ok: false, error: 'not_enough_coins' });
    expect(checkPurchase({ ...p, highestCleared: 5 }, 'equip:blender_speed_2')).toEqual({ ok: false, error: 'requirement_missing' });
    expect(checkPurchase(p, 'skin:cafe')).toEqual({ ok: false, error: 'already_owned' });
    expect(checkPurchase(p, 'ing:banana')).toEqual({ ok: false, error: 'already_owned' });
    expect(checkPurchase(p, 'nope')).toEqual({ ok: false, error: 'unknown_item' });
    expect(checkPurchase({ ...p, coins: 120 }, 'decor:plant').ok).toBe(true);
  });
});
