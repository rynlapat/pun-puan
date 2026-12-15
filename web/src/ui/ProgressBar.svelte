<script lang="ts">
  interface Props {
    value: number;
    max: number;
    marks?: readonly number[];
    label?: string;
  }
  let { value, max, marks = [], label }: Props = $props();

  const top = $derived(max > 0 ? max : 1);
  const clamp = (v: number) => Math.min(Math.max(Number.isFinite(v) ? v : 0, 0), top);
  const pct = (v: number) => (clamp(v) / top) * 100;
</script>

<div
  class="progress"
  role="progressbar"
  aria-label={label}
  aria-valuemin={0}
  aria-valuemax={top}
  aria-valuenow={Math.round(clamp(value))}
>
  <div class="track"><div class="fill" style:width="{pct(value)}%"></div></div>
  {#each marks as m, i (i)}
    <span class="mark" class:reached={value >= m} style:left="{pct(m)}%" aria-hidden="true"></span>
  {/each}
</div>

<style>
  .progress {
    position: relative;
    height: var(--bar-h, 14px);
    min-width: 60px;
  }
  .track {
    position: absolute;
    inset: 0;
    overflow: hidden;
    border-radius: 999px;
    background: rgba(43, 45, 66, 0.1);
    box-shadow: inset 0 1px 2px rgba(43, 45, 66, 0.22);
  }
  .fill {
    position: relative;
    height: 100%;
    border-radius: inherit;
    background: linear-gradient(90deg, var(--mango), #ff8a4d 55%, var(--strawberry));
    transition: width 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
  }
  .fill::after {
    content: '';
    position: absolute;
    top: 18%;
    left: 5px;
    right: 5px;
    height: 30%;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.5);
  }
  .mark {
    position: absolute;
    top: -3px;
    bottom: -3px;
    width: 4px;
    margin-left: -2px;
    border-radius: 2px;
    background: rgba(43, 45, 66, 0.3);
    box-shadow: 0 0 0 1.5px rgba(255, 255, 255, 0.8);
  }
  .mark.reached {
    background: var(--coin);
    box-shadow: 0 0 0 1.5px #fff, 0 0 6px rgba(245, 183, 0, 0.8);
  }
</style>
