<script lang="ts">
  import { rank, type Customer } from '@pun-puan/shared';
  import IngredientChip from '../components/IngredientChip.svelte';
  import { keyLabel } from '../lib/hotkeys';
  import { patienceLevel } from './anim';
  import { orderChips } from './mix';

  interface Props {
    customer: Customer;
    seatKey?: string;
    interactive: boolean;
    reducedMotion: boolean;
    opacity?: number;
    scale?: number;
    onServe?: (customerId: number) => void;
  }
  let { customer, seatKey, interactive, reducedMotion, opacity = 1, scale = 1, onServe }: Props = $props();

  const rankInfo = $derived(rank(customer.rank));
  const order = $derived(customer.order);
  const items = $derived(orderChips(order));
  const left = $derived(customer.patienceMs > 0 ? Math.max(0, Math.min(1, customer.leftMs / customer.patienceMs)) : 0);
  const level = $derived(patienceLevel(left));

  function serve() {
    if (interactive && customer.phase === 'waiting') onServe?.(customer.id);
  }
</script>

<div class="anchor" class:still={reducedMotion} style:opacity style:--k={scale}>
  {#if customer.phase === 'waiting'}
    <button
      type="button"
      class="bubble rank-{customer.rank}"
      data-testid="order-{customer.id}"
      aria-label="เสิร์ฟให้{rankInfo.nameTh}"
      disabled={!interactive}
      onclick={serve}
    >
      <span class="head">
        <span class="ring {level}" style:--left={left} aria-hidden="true">
          <span class="key">{seatKey ? keyLabel(seatKey) : ''}</span>
        </span>
        <span class="rank">{rankInfo.nameTh}</span>
      </span>
      <span class="items">
        {#each items as [id, count] (id)}
          <IngredientChip {id} {count} size="sm" />
        {/each}
      </span>
    </button>
  {:else if customer.paid > 0}
    <div class="coin">
      <span class="disc" aria-hidden="true"></span>
      <span>+{customer.paid}</span>
    </div>
  {/if}
</div>

<style>
  .anchor {
    position: absolute;
    left: 0;
    bottom: 0;
    transform: translateX(-50%) scale(var(--k, 1));
    transform-origin: 50% 100%;
    width: max-content;
    font-family: var(--font);
  }

  .bubble {
    all: unset;
    box-sizing: border-box;
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 5px;
    min-width: 92px;
    max-width: 164px;
    padding: 6px 9px 8px 7px;
    border: 2px solid var(--ink);
    border-radius: 16px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: 0 4px 0 rgba(43, 45, 66, 0.25), 0 12px 24px rgba(43, 45, 66, 0.18);
    cursor: pointer;
    transition: transform 120ms ease-out, box-shadow 120ms ease-out;
    --paper: #fffaf2;
    --rank: var(--ink-soft);
  }
  .bubble::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -8px;
    width: 12px;
    height: 12px;
    background: var(--paper);
    border-right: 2px solid var(--ink);
    border-bottom: 2px solid var(--ink);
    border-bottom-right-radius: 3px;
    transform: translateX(-50%) rotate(45deg);
  }
  .bubble:hover:not(:disabled) {
    transform: translateY(-3px);
    box-shadow: 0 7px 0 rgba(43, 45, 66, 0.25), 0 16px 28px rgba(43, 45, 66, 0.2);
  }
  .bubble:active:not(:disabled) {
    transform: translateY(1px);
    box-shadow: 0 2px 0 rgba(43, 45, 66, 0.25), 0 8px 16px rgba(43, 45, 66, 0.18);
  }
  .bubble:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 3px;
  }
  .bubble:disabled {
    cursor: default;
  }

  .rank-student { --rank: #3466c9; }
  .rank-regular { --rank: var(--ink-soft); }
  .rank-office { --rank: #2a5a9e; }
  .rank-premium { --rank: #6d3cb8; }
  .rank-vip { --rank: #9a6c00; --paper: #fff5d8; }
  .rank-celebrity { --rank: #d1246f; --paper: #fff0f6; }

  .head {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .rank {
    font-size: 12.5px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--rank);
    white-space: nowrap;
  }

  .ring {
    flex: none;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: conic-gradient(var(--ring) calc(var(--left) * 360deg), rgba(43, 45, 66, 0.14) 0);
  }
  .ring.ok { --ring: #1fb978; }
  .ring.warn { --ring: #f2a200; }
  .ring.low { --ring: #ef3e5a; animation: pulse 0.7s ease-in-out infinite alternate; }
  .key {
    display: block;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: var(--paper);
    font-size: 10px;
    font-weight: 800;
    line-height: 16px;
    text-align: center;
    color: var(--ink);
  }

  .items {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  .items :global(.chip) {
    box-shadow: inset 0 0 0 1px rgba(43, 45, 66, 0.14);
  }

  .coin {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 3px 11px 3px 4px;
    border: 2px solid var(--ink);
    border-radius: 999px;
    background: #fff4cf;
    color: #6e4700;
    font-size: 18px;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    line-height: 1.15;
    box-shadow: 0 4px 0 rgba(43, 45, 66, 0.25);
    animation: rise 700ms cubic-bezier(0.2, 0.9, 0.3, 1.25) both;
  }
  .disc {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: radial-gradient(circle at 35% 32%, #fff1a6 0 18%, var(--coin) 55%, #c98f00);
    box-shadow: inset 0 0 0 2px #d99c00;
  }

  .still .bubble,
  .still .ring,
  .still .coin {
    animation: none;
    transition: none;
  }

  @keyframes pulse {
    from { transform: scale(1); }
    to { transform: scale(1.14); }
  }
  @keyframes rise {
    from { opacity: 0; transform: translateY(22px) scale(0.6); }
    to { opacity: 1; transform: none; }
  }
</style>
