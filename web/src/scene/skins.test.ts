import { SKINS } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import { SKIN_SCENE, SKIN_STYLES } from './skins';

const HEX = /^#[0-9a-f]{6}$/i;
const ids = SKINS.map((s) => s.id);

describe('SKIN_STYLES', () => {
  it('has exactly one entry per SkinId', () => {
    expect(Object.keys(SKIN_STYLES).sort()).toEqual([...ids].sort());
  });

  it.each(ids)('%s has a complete palette of valid hex colours', (id) => {
    const style = SKIN_STYLES[id];
    for (const key of ['wall', 'floor', 'counter', 'accent', 'light', 'fog'] as const) {
      expect(style[key], `${id}.${key}`).toMatch(HEX);
    }
  });
});

describe('SKIN_SCENE', () => {
  it.each(ids)('%s has valid secondary colours and lighting', (id) => {
    const scene = SKIN_SCENE[id];
    for (const [key, value] of Object.entries(scene)) {
      if (typeof value === 'string' && key !== 'toneMapping') expect(value, `${id}.${key}`).toMatch(HEX);
      if (typeof value === 'number') expect(value, `${id}.${key}`).toBeGreaterThanOrEqual(0);
    }
    expect(['neutral', 'aces']).toContain(scene.toneMapping);
  });

  it('uses ACES tone mapping for the neon skin', () => {
    expect(SKIN_SCENE.neon.toneMapping).toBe('aces');
  });
});
