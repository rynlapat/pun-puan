<script lang="ts">
  import { starsFor, type LevelDef } from '@pun-puan/shared';
  import { formatNumber } from '../lib/format';
  import Coin from '../ui/Coin.svelte';
  import ProgressBar from '../ui/ProgressBar.svelte';
  import Stars from '../ui/Stars.svelte';

  interface Props { level: LevelDef; coins: number }
  let { level, coins }: Props = $props();

  const goal = $derived(level.targets[2]);
  const stars = $derived(starsFor(level, coins));
</script>

<div class="target">
  <span class="sum">
    <Coin />
    {#key coins}<span class="num">{formatNumber(coins)} / {formatNumber(goal)}</span>{/key}
  </span>
  <span class="tube"><ProgressBar value={coins} max={goal} marks={level.targets} label="เหรียญ" /></span>
  <span class="stars"><Stars count={stars} /></span>
</div>

<style>
  .target {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px 8px 12px;
    border-radius: 999px;
    background: var(--panel);
    -webkit-backdrop-filter: var(--blur);
    backdrop-filter: var(--blur);
    box-shadow: 0 8px 22px rgba(43, 45, 66, 0.16), inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  }
  .sum {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 6.4em;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.3;
  }
  .num {
    display: inline-block;
    font-variant-numeric: tabular-nums;
    animation: bump 360ms cubic-bezier(0.2, 0.9, 0.3, 1.5);
  }
  .tube {
    width: 210px;
    --bar-h: 14px;
  }
  .stars { font-size: 1.25rem; }
  @keyframes bump {
    0% { transform: scale(1); }
    40% { transform: scale(1.22); color: #d7263d; }
    100% { transform: scale(1); }
  }
</style>
