<script lang="ts">
  import { motion } from '../lib/settings.svelte';

  interface Props { count: 0 | 1 | 2 | 3; size?: 'sm' | 'lg' }
  let { count, size = 'sm' }: Props = $props();

  const STAR = 'M12 2.6l2.83 5.94 6.52.78-4.8 4.5 1.25 6.46L12 17.1l-5.8 3.18 1.25-6.46-4.8-4.5 6.52-.78z';
</script>

<span class="stars {size}" class:pop={size === 'lg' && !motion.reduced} role="img" aria-label="{count} ดาว">
  {#each [0, 1, 2] as i (i)}
    <svg class="star" class:on={i < count} style:--i={i} viewBox="0 0 24 24" aria-hidden="true">
      <path d={STAR} />
    </svg>
  {/each}
</span>

<style>
  .stars {
    display: inline-flex;
    align-items: center;
    gap: 0.12em;
    line-height: 0;
  }
  .star {
    width: 1.05em;
    height: 1.05em;
    overflow: visible;
  }
  .star path {
    fill: rgba(43, 45, 66, 0.13);
    stroke: rgba(43, 45, 66, 0.2);
    stroke-width: 1.6;
    stroke-linejoin: round;
  }
  .star.on path {
    fill: var(--coin);
    stroke: #e09b00;
  }

  .lg {
    gap: 6px;
    align-items: flex-end;
  }
  .lg .star { width: 56px; height: 56px; }
  .lg .star:nth-child(2) { width: 72px; height: 72px; translate: 0 -12px; }
  .lg .star path { stroke-width: 1.3; }
  .lg .star.on { filter: drop-shadow(0 3px 0 #c98a00) drop-shadow(0 6px 10px rgba(201, 138, 0, 0.35)); }
  .lg .star:not(.on) path { fill: rgba(43, 45, 66, 0.1); stroke: rgba(43, 45, 66, 0.16); }

  .pop .star.on {
    animation: pop 520ms cubic-bezier(0.2, 0.9, 0.3, 1.35) both;
    animation-delay: calc(240ms + var(--i) * 180ms);
  }
  @keyframes pop {
    0% { transform: scale(0.2) rotate(-35deg); opacity: 0; }
    60% { transform: scale(1.2) rotate(8deg); opacity: 1; }
    100% { transform: scale(1) rotate(0); }
  }
</style>
