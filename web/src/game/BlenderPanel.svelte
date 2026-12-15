<script lang="ts">
  import { INGREDIENTS, SIM, ingredient, type Blender, type IngredientId } from '@pun-puan/shared';
  import IngredientChip from '../components/IngredientChip.svelte';
  import { motion, settings } from '../lib/settings.svelte';
  import Button from '../ui/Button.svelte';
  import ProgressBar from '../ui/ProgressBar.svelte';

  interface Props {
    blenders: readonly Blender[];
    active: number;
    timeMs: number;
    blendMs: number;
    onBlend: () => void;
    onTrash: () => void;
    onSelectBlender: (i: number) => void;
  }
  let { blenders, active, timeMs, blendMs, onBlend, onTrash, onSelectBlender }: Props = $props();

  const jar = $derived(blenders[active] ?? blenders[0]);
  const groups = $derived(
    INGREDIENTS.flatMap((ing): { id: IngredientId; count: number }[] => {
      const count = jar.items.filter((x) => x === ing.id).length;
      return count > 0 ? [{ id: ing.id, count }] : [];
    }),
  );
  const slots = $derived(Array.from({ length: SIM.jarCapacity }, (_, i) => jar.items[i] ?? null));
  const elapsed = $derived(jar.status === 'blending' && jar.doneAtMs !== null ? blendMs - (jar.doneAtMs - timeMs) : 0);
  const canBlend = $derived(jar.status === 'idle' && jar.items.length > 0);
  const canTrash = $derived(jar.status !== 'blending' && jar.items.length > 0);
</script>

<section class="blender {jar.status}" class:solid={settings.lowGraphics} aria-label="เครื่องปั่น">
  {#if blenders.length > 1}
    <div class="switch">
      {#each blenders as b, i (i)}
        <Button size="sm" variant="secondary" pressed={i === active} onclick={() => onSelectBlender(i)} aria-keyshortcuts="Tab">
          <span class="led {b.status}" aria-hidden="true"></span>เครื่อง {i + 1}
        </Button>
      {/each}
    </div>
  {/if}

  <div class="body">
    <div class="jar" class:shake={jar.status === 'blending' && !motion.reduced} aria-hidden="true">
      <span class="lid"></span>
      <span class="glass">
        <span class="layers">
          {#each slots as item, i (i)}
            <span class="layer" style:background={item ? ingredient(item).color : 'transparent'}></span>
          {/each}
        </span>
      </span>
      <span class="base"></span>
    </div>

    <div class="info">
      {#if groups.length === 0}
        <p class="empty">เลือกวัตถุดิบ</p>
      {:else}
        <div class="chips">
          {#each groups as g (g.id)}<IngredientChip id={g.id} count={g.count} size="sm" />{/each}
        </div>
      {/if}
      {#if jar.status === 'blending'}
        <p class="status">กำลังปั่น…</p>
        <span class="tube"><ProgressBar value={elapsed} max={blendMs} label="กำลังปั่น" /></span>
      {:else if jar.status === 'ready'}
        <p class="status ready">พร้อมเสิร์ฟ — แตะลูกค้า</p>
      {/if}
    </div>
  </div>

  <div class="actions">
    <Button class="grow" disabled={!canBlend} onclick={onBlend} aria-keyshortcuts="Space">
      ปั่น<kbd aria-hidden="true">Space</kbd>
    </Button>
    <Button variant="danger" disabled={!canTrash} onclick={onTrash} aria-keyshortcuts="Backspace Delete">
      เททิ้ง<kbd aria-hidden="true">Del</kbd>
    </Button>
  </div>
</section>

<style>
  .blender {
    box-sizing: border-box;
    width: 316px;
    padding: 12px;
    border-radius: 24px;
    background: var(--panel);
    -webkit-backdrop-filter: var(--blur) saturate(1.3);
    backdrop-filter: var(--blur) saturate(1.3);
    box-shadow: var(--shadow), inset 0 0 0 1px rgba(255, 255, 255, 0.6);
    transition: box-shadow 200ms ease;
  }
  .blender.ready {
    box-shadow: var(--shadow), inset 0 0 0 2px var(--mint), 0 0 0 4px rgba(61, 220, 151, 0.25);
  }
  .solid {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }

  .switch {
    display: flex;
    gap: 8px;
    margin-bottom: 10px;
  }
  .led {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: rgba(43, 45, 66, 0.25);
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.8);
  }
  .led.blending { background: var(--mango); }
  .led.ready { background: var(--mint); }

  .body {
    display: flex;
    gap: 12px;
    align-items: center;
    min-height: 80px;
  }

  .jar {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 46px;
  }
  .lid {
    width: 34px;
    height: 6px;
    border-radius: 4px 4px 1px 1px;
    background: var(--ink);
  }
  .glass {
    position: relative;
    width: 38px;
    height: 52px;
    overflow: hidden;
    border-radius: 3px 3px 10px 10px;
    background: rgba(255, 255, 255, 0.7);
    box-shadow: inset 0 0 0 2px rgba(43, 45, 66, 0.22), inset 5px 0 0 rgba(255, 255, 255, 0.6);
  }
  .layers {
    position: absolute;
    inset: 3px;
    display: flex;
    flex-direction: column-reverse;
    border-radius: 0 0 8px 8px;
    overflow: hidden;
    transition: filter 400ms ease;
  }
  .layer {
    flex: 1;
    box-shadow: inset 0 -1px 0 rgba(43, 45, 66, 0.12);
  }
  .blending .layers { filter: blur(2px) saturate(1.2); }
  .ready .layers { filter: blur(5px) saturate(1.25); }
  .base {
    width: 46px;
    height: 12px;
    margin-top: -2px;
    border-radius: 6px 6px 8px 8px;
    background: linear-gradient(var(--strawberry), #e0435c);
    box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.35);
  }
  .shake { animation: shake 140ms linear infinite; }
  @keyframes shake {
    0%, 100% { transform: rotate(0); }
    25% { transform: rotate(-4deg) translateX(-1px); }
    75% { transform: rotate(4deg) translateX(1px); }
  }

  .info {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
  .chips :global(.chip) { box-shadow: inset 0 0 0 1px rgba(43, 45, 66, 0.1); }
  .empty {
    margin: 0;
    color: var(--ink-soft);
    font-size: 0.9375rem;
    line-height: 1.5;
  }
  .status {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 700;
    line-height: 1.45;
    color: #9a5000;
  }
  .status.ready { color: #0f7a4f; }
  .tube { --bar-h: 10px; display: block; }

  .actions {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }
  .actions :global(.grow) { flex: 1; }
  kbd {
    padding: 0.05em 0.45em;
    border-radius: 6px;
    background: rgba(43, 45, 66, 0.12);
    font: 600 0.6875rem / 1.4 var(--font);
    letter-spacing: 0.02em;
  }
</style>
