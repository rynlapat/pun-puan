import {
  SHOP_ITEMS, SKINS, checkPurchase, ingredient, shopItem,
  type DecorId, type IngredientId, type ItemId, type ItemKind, type Profile, type ShopItem, type SkinId,
} from '@pun-puan/shared';
import { SKIN_STYLES } from '../scene/skins';
import type { SceneLook } from '../scene/types';

export type ItemState = 'equipped' | 'owned' | 'locked' | 'poor' | 'buyable';

export const TABS: readonly { kind: ItemKind; label: string }[] = [
  { kind: 'ingredient', label: 'วัตถุดิบ' },
  { kind: 'equipment', label: 'อุปกรณ์' },
  { kind: 'decor', label: 'ของตกแต่ง' },
  { kind: 'skin', label: 'ธีมร้าน' },
];

const STARTER_SKIN_DESC: Partial<Record<SkinId, string>> = {
  cafe: 'ผนังสีครีม เคาน์เตอร์มินต์ ธงราวสีสด',
};

const SKIN_ITEMS: readonly ShopItem[] = SKINS.map(
  (s) =>
    shopItem(`skin:${s.id}`) ?? {
      id: `skin:${s.id}`, kind: 'skin', nameTh: s.nameTh, descTh: STARTER_SKIN_DESC[s.id] ?? '',
      price: 0, points: 0, requiresCleared: 0, requiresItem: null,
    },
);

export function itemsOf(kind: ItemKind): readonly ShopItem[] {
  return kind === 'skin' ? SKIN_ITEMS : SHOP_ITEMS.filter((i) => i.kind === kind);
}

const owns = (p: Profile, id: string): boolean => (p.owned as readonly string[]).includes(id);
const suffix = (id: string): string => id.slice(id.indexOf(':') + 1);
const DECOR_ORDER: readonly DecorId[] = SHOP_ITEMS.filter((i) => i.kind === 'decor').map((i) => suffix(i.id) as DecorId);

export function itemState(p: Profile, item: ShopItem): ItemState {
  if (owns(p, item.id)) {
    const inUse =
      item.kind === 'skin' ? p.equippedSkin === suffix(item.id)
      : item.kind === 'decor' ? (p.equippedDecor as readonly string[]).includes(suffix(item.id))
      : false;
    return inUse ? 'equipped' : 'owned';
  }
  const check = checkPurchase(p, item.id);
  if (check.ok) return 'buyable';
  if (check.error === 'not_enough_coins') return 'poor';
  if (check.error === 'already_owned') return 'owned';
  return 'locked';
}

export function lockText(p: Profile, item: ShopItem): string | null {
  if (item.requiresCleared > p.highestCleared) return `ต้องผ่านด่าน ${item.requiresCleared} ก่อน`;
  if (item.requiresItem !== null && !owns(p, item.requiresItem))
    return `ต้องมี ${shopItem(item.requiresItem)?.nameTh ?? item.requiresItem} ก่อน`;
  return null;
}

export function profileLook(p: Profile): SceneLook {
  return { skin: p.equippedSkin, decor: [...p.equippedDecor], secondBlender: owns(p, 'equip:second_blender') };
}

export function previewLook(p: Profile, item: ShopItem): SceneLook | null {
  const look = profileLook(p);
  if (item.kind === 'skin') return { ...look, skin: suffix(item.id) as SkinId };
  if (item.kind === 'decor') {
    const on = new Set<string>([...look.decor, suffix(item.id)]);
    return { ...look, decor: DECOR_ORDER.filter((d) => on.has(d)) };
  }
  return null;
}

export type CardAct = 'buy' | 'equip' | 'unequip' | 'preview' | 'unpreview';
export interface CardButton { label: string; act: CardAct | null }

export function cardButtons(p: Profile, item: ShopItem, previewing: boolean): CardButton[] {
  const state = itemState(p, item);
  const cosmetic = item.kind === 'skin' || item.kind === 'decor';
  if (state === 'equipped') return [item.kind === 'decor' ? { label: 'เก็บออก', act: 'unequip' } : { label: 'ใช้อยู่', act: null }];
  if (state === 'owned') {
    if (item.kind === 'skin') return [{ label: 'ใช้ธีมนี้', act: 'equip' }];
    if (item.kind === 'decor') return [{ label: 'วางในร้าน', act: 'equip' }];
    return [{ label: 'มีแล้ว', act: null }];
  }
  const main: CardButton =
    state === 'buyable' ? { label: 'ซื้อ', act: 'buy' }
    : state === 'poor' ? { label: 'เหรียญไม่พอ', act: null }
    : { label: lockText(p, item) ?? 'ยังซื้อไม่ได้', act: null };
  if (!cosmetic) return [main];
  return [main, previewing ? { label: 'เลิกดูตัวอย่าง', act: 'unpreview' } : { label: 'ดูตัวอย่าง', act: 'preview' }];
}

export const coinsShort = (p: Profile, item: ShopItem): number => Math.max(0, item.price - p.coins);

const TINTS: Partial<Record<ItemId, string>> = {
  'ing:coconut': '#A3734F', 'ing:yogurt': '#FF8FA3',
  'equip:blender_speed_1': '#FFB627', 'equip:blender_speed_2': '#FF5D73', 'equip:second_blender': '#FF8A4D',
  'equip:bell_1': '#F5B700', 'equip:bell_2': '#E8A317',
  'decor:plant': '#4FAE5C', 'decor:balloons': '#FF5D73', 'decor:menu_board': '#3E7A64', 'decor:lamp': '#FFB627',
  'decor:fruit_shelf': '#F8A13F', 'decor:neon_sign': '#FF3CAC', 'decor:lucky_cat': '#E63946', 'decor:aquarium': '#2FB8D3',
};

export function tintOf(item: ShopItem): string {
  const tint = TINTS[item.id];
  if (tint) return tint;
  if (item.kind === 'ingredient') return ingredient(suffix(item.id) as IngredientId).color;
  if (item.kind === 'skin') return SKIN_STYLES[suffix(item.id) as SkinId].accent;
  return '#FFB627';
}
