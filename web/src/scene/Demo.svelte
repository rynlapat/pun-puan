<script lang="ts">
  import { SHOP_ITEMS, SKINS, type DecorId, type IngredientId, type SimState, type SkinId } from '@pun-puan/shared';
  import { onDestroy } from 'svelte';
  import { motion } from '../lib/settings.svelte';
  import Stage from './Stage.svelte';
  import { FIXTURES, fixture, fixtureIngredients, liveFrame, type FixtureName } from './fixtures';
  import type { Quality, RenderInfo, SceneLook } from './types';

  const q = new URLSearchParams(location.search);
  function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
    return (allowed as readonly string[]).includes(value ?? '') ? (value as T) : fallback;
  }

  const skin = pick<SkinId>(q.get('skin'), SKINS.map((s) => s.id), 'cafe');
  const name = pick<FixtureName>(q.get('fixture'), FIXTURES, 'busy');
  const blenders = q.get('blenders') === '2' ? 2 : 1;
  const forceReduce = q.get('motion') === 'reduce';
  const decor: DecorId[] = q.get('decor') === 'all'
    ? SHOP_ITEMS.flatMap((i) => (i.kind === 'decor' ? [i.id.slice('decor:'.length) as DecorId] : []))
    : [];

  let quality = $state<Quality>(pick<Quality>(q.get('quality'), ['high', 'low'], 'high'));
  const reducedMotion = $derived(forceReduce || motion.reduced);
  const look: SceneLook = { skin, decor, secondBlender: blenders === 2 };
  const live = q.get('live') === '1';
  const shopDocked = q.get('dock') === 'shop';
  const base = live ? { ...fixture('busy', blenders)!, customers: [] } : null;
  let sim = $state.raw<SimState | null>(base ? liveFrame(base, 0) : fixture(name, blenders));
  const ingredients = fixtureIngredients(live ? 'busy' : name);

  let raf = 0;
  if (base) {
    const t0 = performance.now();
    const tick = (now: number) => {
      sim = liveFrame(base, now - t0);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  onDestroy(() => cancelAnimationFrame(raf));

  let last: RenderInfo = { calls: 0, triangles: 0 };
  (window as unknown as { __ppDemo: { renderInfo: () => RenderInfo } }).__ppDemo = { renderInfo: () => last };

  const log = (msg: string) => console.log(`[demo] ${msg}`);
</script>

<div class="demo" data-testid="scene-demo">
  <Stage
    {look}
    {sim}
    {ingredients}
    {quality}
    {reducedMotion}
    interactive={live || name !== 'menu'}
    {shopDocked}
    onIngredient={(id: IngredientId) => log(`ingredient ${id}`)}
    onBlender={(i: number) => log(`blender ${i}`)}
    onServe={(id: number) => log(`serve ${id}`)}
    onRenderInfo={(info: RenderInfo) => (last = info)}
    onNoWebGL={() => log('no webgl')}
  />
  <div class="corner">
    <span class="mode">โหมด: {quality === 'high' ? 'สวย' : 'ประหยัด'}</span>
    <button type="button" onclick={() => (quality = quality === 'high' ? 'low' : 'high')}>สลับคุณภาพ</button>
  </div>
</div>

<style>
  .demo {
    position: fixed;
    inset: 0;
  }
  .corner {
    position: absolute;
    right: 16px;
    bottom: 16px;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 6px 6px 14px;
    border-radius: 999px;
    background: var(--panel);
    backdrop-filter: var(--blur);
    box-shadow: var(--shadow);
    font-size: 0.9rem;
  }
  .mode {
    color: var(--ink-soft);
  }
  button {
    font: inherit;
    font-weight: 700;
    padding: 8px 16px;
    border: 0;
    border-radius: 999px;
    background: var(--ink);
    color: var(--cream);
    cursor: pointer;
  }
  button:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 2px;
  }
</style>
