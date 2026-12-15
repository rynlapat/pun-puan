<script lang="ts">
  import { formatNumber } from '../lib/format';
  import Coin from './Coin.svelte';

  interface Props { value: number; label?: string }
  let { value, label }: Props = $props();
</script>

<span class="badge">
  {#if label}<span class="label">{label}</span>{/if}
  <span class="amount" role="img" aria-label="{value} เหรียญ"><Coin /><span class="num">{formatNumber(value)}</span></span>
</span>

<style>
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    padding: 0.28em 0.85em 0.28em 0.45em;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.94);
    box-shadow: inset 0 0 0 1.5px rgba(245, 183, 0, 0.35), 0 2px 0 rgba(43, 45, 66, 0.1);
    color: var(--ink);
    font: 700 1rem / 1.3 var(--font);
    white-space: nowrap;
  }
  .label {
    padding-left: 0.35em;
    font-weight: 500;
    color: var(--ink-soft);
  }
  .amount {
    display: inline-flex;
    align-items: center;
    gap: 0.35em;
  }
  .num { font-variant-numeric: tabular-nums; }
</style>
