import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'pun-puan.settings.v1';
const fresh = () => import('./settings.svelte');

beforeEach(() => {
  localStorage.clear();
  vi.resetModules();
});

describe('settings', () => {
  it('defaults to full graphics and no reduced motion (jsdom has no matchMedia)', async () => {
    const { settings, motion } = await fresh();
    expect(settings.lowGraphics).toBe(false);
    expect(motion.reduced).toBe(false);
  });

  it('loads and persists lowGraphics', async () => {
    localStorage.setItem(KEY, JSON.stringify({ lowGraphics: true }));
    const { settings, setLowGraphics } = await fresh();
    expect(settings.lowGraphics).toBe(true);
    setLowGraphics(false);
    expect(settings.lowGraphics).toBe(false);
    expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({ lowGraphics: false });
  });

  it('falls back to defaults on corrupt JSON', async () => {
    localStorage.setItem(KEY, '{');
    const { settings } = await fresh();
    expect(settings.lowGraphics).toBe(false);
  });
});
