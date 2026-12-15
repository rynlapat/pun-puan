<script lang="ts">
  import type { IngredientId, SimState } from '@pun-puan/shared';
  import { formatTime } from '../lib/format';
  import { motion, settings } from '../lib/settings.svelte';
  import Button from '../ui/Button.svelte';
  import BlenderPanel from './BlenderPanel.svelte';
  import IngredientBar from './IngredientBar.svelte';
  import TargetBar from './TargetBar.svelte';

  interface Props {
    sim: SimState;
    toast: string | null;
    onIngredient: (id: IngredientId) => void;
    onBlend: () => void;
    onTrash: () => void;
    onSelectBlender: (i: number) => void;
    onPause: () => void;
  }
  let { sim, toast, onIngredient, onBlend, onTrash, onSelectBlender, onPause }: Props = $props();

  const level = $derived(sim.config.level);
  const leftMs = $derived(level.durationSec * 1000 - sim.timeMs);
  const urgent = $derived(leftMs < 10_000);
  const activeJar = $derived(sim.blenders[sim.activeBlender]);
  const jarBusy = $derived(!activeJar || activeJar.status !== 'idle');
</script>

<div class="hud" class:solid={settings.lowGraphics} data-testid="hud">
  <div class="top">
    <div class="clock pod" class:urgent>
      <span class="lvl">ด่าน {level.id}</span>
      <span class="time" class:urgent class:pulse={urgent && !motion.reduced} role="timer">{formatTime(leftMs)}</span>
    </div>

    <div class="goal"><TargetBar {level} coins={sim.coins} /></div>

    <div class="pause">
      <Button variant="secondary" ariaLabel="พักเกม" onclick={onPause} aria-keyshortcuts="Escape">
        <span class="bars" aria-hidden="true"></span>พัก<kbd aria-hidden="true">Esc</kbd>
      </Button>
    </div>
  </div>

  <div class="toast-slot" role="status">{#if toast}{#key toast}<span class="toast">{toast}</span>{/key}{/if}</div>

  <div class="bottom">
    <div class="ingredients">
      <IngredientBar ingredients={sim.config.ingredients} disabled={jarBusy} {onIngredient} />
    </div>
    <div class="blenders">
      <BlenderPanel
        blenders={sim.blenders}
        active={sim.activeBlender}
        timeMs={sim.timeMs}
        blendMs={sim.config.blendMs}
        {onBlend}
        {onTrash}
        {onSelectBlender}
      />
    </div>
  </div>
</div>

<style>
  .hud {
    position: fixed;
    inset: 0;
    z-index: 10;
    pointer-events: none;
    color: var(--ink);
    font-family: var(--font);
  }
  .top {
    position: absolute;
    top: 16px;
    left: 16px;
    right: 16px;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: start;
    gap: 16px;
  }
  .top > *, .bottom > * { pointer-events: auto; }
  .pause { justify-self: end; }

  .pod {
    border-radius: 20px;
    background: var(--panel);
    -webkit-backdrop-filter: var(--blur);
    backdrop-filter: var(--blur);
    box-shadow: 0 8px 22px rgba(43, 45, 66, 0.16), inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  }
  .solid .pod, .solid .goal :global(.target), .solid .ingredients :global(.bar) {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }

  .clock {
    justify-self: start;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    min-width: 96px;
    padding: 6px 18px 8px;
    transition: box-shadow 200ms ease;
  }
  .clock.urgent {
    box-shadow: 0 8px 22px rgba(215, 38, 61, 0.22), inset 0 0 0 2px rgba(255, 93, 115, 0.75);
  }
  .lvl {
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.5;
    color: var(--ink-soft);
  }
  .time {
    display: inline-block;
    font-size: 2rem;
    font-weight: 700;
    line-height: 1.15;
    font-variant-numeric: tabular-nums;
    transform-origin: 30% 60%;
  }
  .time.urgent { color: #d7263d; }
  .time.pulse { animation: pulse 1s ease-in-out infinite; }
  @keyframes pulse {
    0%, 100% { transform: scale(1); }
    18% { transform: scale(1.14); }
  }

  .bars {
    width: 10px;
    height: 12px;
    border-inline: 3.5px solid currentColor;
    box-sizing: border-box;
    border-radius: 1px;
  }
  kbd {
    padding: 0.05em 0.45em;
    border-radius: 6px;
    background: rgba(43, 45, 66, 0.1);
    font: 600 0.6875rem / 1.4 var(--font);
  }

  .toast-slot {
    position: absolute;
    top: 72px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    justify-content: center;
    width: max-content;
    max-width: calc(100% - 32px);
  }
  .toast {
    padding: 8px 20px;
    border-radius: 999px;
    background: var(--ink);
    color: #fff;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.5;
    box-shadow: 0 10px 24px rgba(43, 45, 66, 0.3);
    animation: toast-in 260ms cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
  }
  @keyframes toast-in {
    from { opacity: 0; transform: translateY(-10px) scale(0.92); }
  }

  .bottom {
    position: absolute;
    left: 16px;
    right: 16px;
    bottom: 16px;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    pointer-events: none;
  }
  .ingredients {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 920px;
  }
  .blenders { flex: none; }
</style>
