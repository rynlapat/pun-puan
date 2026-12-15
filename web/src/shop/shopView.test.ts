import { INGREDIENTS, STARTER_ITEMS, shopItem, type ItemId, type ShopItem } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import { makeProfile } from '../ui/fixtures';
import { TABS, cardButtons, itemState, itemsOf, lockText, previewLook, profileLook } from './shopView';

const item = (id: ItemId): ShopItem => shopItem(id)!;
const own = (...ids: ItemId[]): ItemId[] => [...STARTER_ITEMS, ...ids];
const cafe = () => itemsOf('skin').find((i) => i.id === 'skin:cafe')!;

describe('itemState', () => {
  it('equipped: an owned theme in use, an owned decoration placed in the shop', () => {
    const p = makeProfile({ owned: own('skin:beach', 'decor:plant'), equippedSkin: 'beach', equippedDecor: ['plant'] });
    expect(itemState(p, item('skin:beach'))).toBe('equipped');
    expect(itemState(p, item('decor:plant'))).toBe('equipped');
  });

  it('owned: owned ingredients and equipment, a stored decoration, a theme not in use', () => {
    const p = makeProfile({ owned: own('ing:blueberry', 'equip:bell_1', 'decor:plant', 'skin:beach'), equippedSkin: 'cafe', equippedDecor: [] });
    expect(itemState(p, item('ing:blueberry'))).toBe('owned');
    expect(itemState(p, item('equip:bell_1'))).toBe('owned');
    expect(itemState(p, item('decor:plant'))).toBe('owned');
    expect(itemState(p, item('skin:beach'))).toBe('owned');
  });

  it('locked: the required level is not cleared, or the lower tier is missing (even with coins to spare)', () => {
    expect(itemState(makeProfile({ coins: 5000, highestCleared: 0 }), item('ing:blueberry'))).toBe('locked');
    expect(itemState(makeProfile({ coins: 5000, highestCleared: 5 }), item('equip:blender_speed_2'))).toBe('locked');
  });

  it('poor: requirements met but not enough coins', () => {
    expect(itemState(makeProfile({ coins: 100, highestCleared: 10 }), item('ing:honey'))).toBe('poor');
    expect(itemState(makeProfile({ coins: 119 }), item('decor:plant'))).toBe('poor');
  });

  it('buyable: requirements met and enough coins (the exact price is enough)', () => {
    expect(itemState(makeProfile({ coins: 120 }), item('decor:plant'))).toBe('buyable');
    expect(itemState(makeProfile({ coins: 800, highestCleared: 5, owned: own('equip:blender_speed_1') }), item('equip:blender_speed_2'))).toBe('buyable');
  });

  it('the starter café theme is in use by default and owned once another theme is in use', () => {
    expect(itemState(makeProfile(), cafe())).toBe('equipped');
    expect(itemState(makeProfile({ owned: own('skin:neon'), equippedSkin: 'neon' }), cafe())).toBe('owned');
  });
});

describe('lockText', () => {
  it('names the level to clear first', () => {
    expect(lockText(makeProfile({ highestCleared: 0 }), item('ing:blueberry'))).toBe('ต้องผ่านด่าน 1 ก่อน');
    expect(lockText(makeProfile({ highestCleared: 2 }), item('equip:blender_speed_2'))).toBe('ต้องผ่านด่าน 5 ก่อน');
  });

  it('then names the item needed first', () => {
    expect(lockText(makeProfile({ highestCleared: 5 }), item('equip:blender_speed_2'))).toBe('ต้องมี เครื่องปั่นเทอร์โบ ขั้น 1 ก่อน');
    expect(lockText(makeProfile({ highestCleared: 8 }), item('equip:bell_2'))).toBe('ต้องมี กระดิ่งต้อนรับ ขั้น 1 ก่อน');
  });

  it('is null when nothing is missing', () => {
    expect(lockText(makeProfile(), item('decor:plant'))).toBeNull();
    expect(lockText(makeProfile({ highestCleared: 1 }), item('ing:blueberry'))).toBeNull();
    expect(lockText(makeProfile({ highestCleared: 5, owned: own('equip:blender_speed_1') }), item('equip:blender_speed_2'))).toBeNull();
  });
});

describe('tabs and items', () => {
  it('has the four tabs in order', () => {
    expect(TABS.map((t) => t.label)).toEqual(['วัตถุดิบ', 'อุปกรณ์', 'ของตกแต่ง', 'ธีมร้าน']);
    expect(TABS.map((t) => t.kind)).toEqual(['ingredient', 'equipment', 'decor', 'skin']);
  });

  it('lists the 10 ingredients for sale in catalogue order', () => {
    const ids = itemsOf('ingredient').map((i) => i.id);
    expect(ids).toEqual(INGREDIENTS.filter((i) => !i.starter).map((i) => `ing:${i.id}`));
  });

  it('lists 5 equipment items and 8 decorations', () => {
    expect(itemsOf('equipment')).toHaveLength(5);
    expect(itemsOf('decor').map((i) => i.id)).toEqual([
      'decor:plant', 'decor:balloons', 'decor:menu_board', 'decor:lamp',
      'decor:fruit_shelf', 'decor:neon_sign', 'decor:lucky_cat', 'decor:aquarium',
    ]);
  });

  it('lists the themes from SKINS, the free café first', () => {
    const skins = itemsOf('skin');
    expect(skins.map((i) => i.id)).toEqual(['skin:cafe', 'skin:beach', 'skin:japan', 'skin:neon']);
    expect(skins[0]).toMatchObject({ kind: 'skin', nameTh: 'ร้านคาเฟ่สดใส', price: 0, points: 0, requiresCleared: 0, requiresItem: null });
    expect(skins[1]).toBe(item('skin:beach'));
  });
});

describe('looks', () => {
  const p = makeProfile({
    owned: own('decor:plant', 'decor:neon_sign', 'equip:second_blender'),
    equippedSkin: 'cafe',
    equippedDecor: ['plant', 'neon_sign'],
  });

  it('builds the current look from the profile', () => {
    expect(profileLook(p)).toEqual({ skin: 'cafe', decor: ['plant', 'neon_sign'], secondBlender: true });
    expect(profileLook(makeProfile())).toEqual({ skin: 'cafe', decor: [], secondBlender: false });
  });

  it('previews a theme on top of the current look', () => {
    expect(previewLook(p, item('skin:beach'))).toEqual({ skin: 'beach', decor: ['plant', 'neon_sign'], secondBlender: true });
  });

  it('previews a decoration added to the current look, in catalogue order', () => {
    expect(previewLook(p, item('decor:lamp'))).toEqual({ skin: 'cafe', decor: ['plant', 'lamp', 'neon_sign'], secondBlender: true });
  });

  it('has no preview for ingredients and equipment', () => {
    expect(previewLook(p, item('ing:kiwi'))).toBeNull();
    expect(previewLook(p, item('equip:bell_1'))).toBeNull();
  });

  it('never changes the profile', () => {
    const before = structuredClone(p);
    previewLook(p, item('decor:lamp'));
    previewLook(p, item('skin:japan'));
    expect(p).toEqual(before);
  });
});

describe('cardButtons', () => {
  const labels = (...args: Parameters<typeof cardButtons>) => cardButtons(...args).map((b) => [b.label, b.act]);

  it('ingredients and equipment: มีแล้ว / ซื้อ / เหรียญไม่พอ / the lock text', () => {
    expect(labels(makeProfile({ owned: own('ing:blueberry') }), item('ing:blueberry'), false)).toEqual([['มีแล้ว', null]]);
    expect(labels(makeProfile({ coins: 150, highestCleared: 1 }), item('ing:blueberry'), false)).toEqual([['ซื้อ', 'buy']]);
    expect(labels(makeProfile({ coins: 100, highestCleared: 10 }), item('ing:honey'), false)).toEqual([['เหรียญไม่พอ', null]]);
    expect(labels(makeProfile({ highestCleared: 0 }), item('ing:blueberry'), false)).toEqual([['ต้องผ่านด่าน 1 ก่อน', null]]);
  });

  it('themes: ใช้อยู่ / ใช้ธีมนี้ / buy plus ดูตัวอย่าง', () => {
    const p = makeProfile({ coins: 1200, highestCleared: 4, owned: own('skin:beach') });
    expect(labels(p, cafe(), false)).toEqual([['ใช้อยู่', null]]);
    expect(labels(p, item('skin:beach'), false)).toEqual([['ใช้ธีมนี้', 'equip']]);
    expect(labels(p, item('skin:japan'), false)).toEqual([['ต้องผ่านด่าน 8 ก่อน', null], ['ดูตัวอย่าง', 'preview']]);
    expect(labels(p, item('skin:japan'), true)).toEqual([['ต้องผ่านด่าน 8 ก่อน', null], ['เลิกดูตัวอย่าง', 'unpreview']]);
  });

  it('decorations: เก็บออก / วางในร้าน / buy plus ดูตัวอย่าง', () => {
    const p = makeProfile({ coins: 300, owned: own('decor:plant', 'decor:balloons'), equippedDecor: ['plant'] });
    expect(labels(p, item('decor:plant'), false)).toEqual([['เก็บออก', 'unequip']]);
    expect(labels(p, item('decor:balloons'), false)).toEqual([['วางในร้าน', 'equip']]);
    expect(labels(p, item('decor:lamp'), false)).toEqual([['ซื้อ', 'buy'], ['ดูตัวอย่าง', 'preview']]);
    expect(labels(p, item('decor:aquarium'), false)).toEqual([['เหรียญไม่พอ', null], ['ดูตัวอย่าง', 'preview']]);
  });
});
