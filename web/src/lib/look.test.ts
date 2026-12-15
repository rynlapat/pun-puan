import { STARTER_ITEMS, type Profile } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import type { SceneLook } from '../scene/types';
import { lookOf } from './look';

const profile = (p: Partial<Profile> = {}): Profile => ({
  playerId: 'p', name: 'ทดสอบ', flag: 'TH', coins: 0, shopPoints: 0, highestCleared: 0,
  stars: Array.from({ length: 15 }, () => 0), owned: [...STARTER_ITEMS], equippedSkin: 'cafe', equippedDecor: [],
  ...p,
});

describe('lookOf', () => {
  it('uses the default café with no player', () => {
    expect(lookOf(null, null)).toEqual({ skin: 'cafe', decor: [], secondBlender: false });
  });

  it("follows the player's equipped skin, decor and second blender", () => {
    const p = profile({
      owned: [...STARTER_ITEMS, 'skin:neon', 'decor:plant', 'decor:lamp', 'equip:second_blender'],
      equippedSkin: 'neon',
      equippedDecor: ['plant', 'lamp'],
    });
    expect(lookOf(p, null)).toEqual({ skin: 'neon', decor: ['plant', 'lamp'], secondBlender: true });
    expect(lookOf(profile(), null).secondBlender).toBe(false);
  });

  it('shows the shop preview instead, with or without a player', () => {
    const preview: SceneLook = { skin: 'japan', decor: ['aquarium'], secondBlender: false };
    expect(lookOf(profile({ equippedSkin: 'beach' }), preview)).toBe(preview);
    expect(lookOf(null, preview)).toBe(preview);
  });
});
