import type { Profile } from '../api';
import { INGREDIENTS, RANKS, SHOP_ITEMS, SIM, STARTER_ITEMS, type IngredientId, type LevelDef, type ShopItem } from '../catalogue';

export interface EquipmentStats { blendMs: number; blenders: 1 | 2; patienceBonus: number }

export function equipmentStats(owned: readonly string[]): EquipmentStats {
  const has = (id: string) => owned.includes(id);
  const blendMs = has('equip:blender_speed_2') ? SIM.blendMsByTier[2] : has('equip:blender_speed_1') ? SIM.blendMsByTier[1] : SIM.blendMsByTier[0];
  const patienceBonus = has('equip:bell_2') ? SIM.bellBonusByTier[2] : has('equip:bell_1') ? SIM.bellBonusByTier[1] : SIM.bellBonusByTier[0];
  return { blendMs, blenders: has('equip:second_blender') ? 2 : 1, patienceBonus };
}

export function ownedIngredients(owned: readonly string[]): IngredientId[] {
  return INGREDIENTS.filter((i) => owned.includes(`ing:${i.id}`)).map((i) => i.id);
}

export type PurchaseCheck =
  | { ok: true; item: ShopItem }
  | { ok: false; error: 'unknown_item' | 'already_owned' | 'requirement_missing' | 'not_enough_coins' };

export function checkPurchase(p: Pick<Profile, 'coins' | 'owned' | 'highestCleared'>, itemId: string): PurchaseCheck {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: (STARTER_ITEMS as readonly string[]).includes(itemId) ? 'already_owned' : 'unknown_item' };
  if ((p.owned as readonly string[]).includes(item.id)) return { ok: false, error: 'already_owned' };
  if (item.requiresCleared > p.highestCleared || (item.requiresItem !== null && !(p.owned as readonly string[]).includes(item.requiresItem)))
    return { ok: false, error: 'requirement_missing' };
  if (p.coins < item.price) return { ok: false, error: 'not_enough_coins' };
  return { ok: true, item };
}

export function maxPlausibleCoins(level: LevelDef, owned: readonly string[]): number {
  const { blendMs, blenders } = equipmentStats(owned);
  const ms = level.durationSec * 1000;
  const spawns = Math.floor((ms - SIM.firstSpawnMs) / (level.spawnMinSec * 1000)) + 1;
  const blends = blenders * Math.floor(ms / blendMs);
  const serves = Math.min(spawns, blends);
  const maxValue = Math.max(...ownedIngredients(owned).map((id) => INGREDIENTS.find((i) => i.id === id)!.value));
  const maxMult = Math.max(...RANKS.filter((_, i) => level.rankWeights[i]! > 0).map((r) => r.payMult));
  return Math.ceil(serves * (level.itemsMax * maxValue * maxMult + 1) * (1 + SIM.tipMax));
}
