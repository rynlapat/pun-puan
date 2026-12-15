<script module lang="ts">
  function capPath(teeth = 18, outer = 19, inner = 17.1): string {
    const pts: string[] = [];
    for (let i = 0; i < teeth * 2; i++) {
      const a = (Math.PI * i) / teeth - Math.PI / 2;
      const r = i % 2 === 0 ? outer : inner;
      pts.push(`${(20 + r * Math.cos(a)).toFixed(2)} ${(20 + r * Math.sin(a)).toFixed(2)}`);
    }
    return `M${pts.join('L')}Z`;
  }
  const CAP = capPath();
  const MEDAL = ['gold', 'silver', 'bronze'] as const;
</script>

<script lang="ts">
  import type { LeaderboardRes, LeaderRow } from '@pun-puan/shared';
  import { onMount } from 'svelte';
  import { ApiFail, api } from '../lib/api';
  import { formatNumber } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import { countryName, flagOf } from '../profile/countries';
  import Button from '../ui/Button.svelte';

  interface Props { onBack: () => void }
  let { onBack }: Props = $props();

  const uid = $props.id();
  type Load =
    | { kind: 'idle' }
    | { kind: 'loading' }
    | { kind: 'error'; reason: string }
    | { kind: 'ready'; board: LeaderboardRes };
  let load = $state<Load>({ kind: 'idle' });
  let request = 0;

  async function fetchBoard() {
    const mine = ++request;
    load = { kind: 'loading' };
    try {
      const board = await api.leaderboard();
      if (mine === request) load = { kind: 'ready', board };
    } catch (err) {
      if (mine === request) load = { kind: 'error', reason: err instanceof ApiFail ? err.message : '' };
    }
  }

  const outside = $derived(
    load.kind === 'ready' && load.board.me !== null && !load.board.rows.some((r) => r.you) ? load.board.me : null,
  );

  let heading: HTMLHeadingElement | undefined = $state();
  onMount(() => {
    heading?.focus({ preventScroll: true });
    fetchBoard();
    return () => {
      request++;
    };
  });
</script>

{#snippet headers(hidden: boolean)}
  <thead class:silent={hidden}>
    <tr>
      <th scope="col" class="rank"><span class:sr={hidden}>อันดับ</span></th>
      <th scope="col" class="who"><span class:sr={hidden}>ผู้เล่น</span></th>
      <th scope="col" class="pts"><span class:sr={hidden}>แต้มร้าน</span></th>
    </tr>
  </thead>
{/snippet}

{#snippet row(r: LeaderRow)}
  {@const country = countryName(r.flag)}
  <tr class:you={r.you}>
    <td class="rank">
      {#if r.rank >= 1 && r.rank <= 3}
        <span class="medal {MEDAL[r.rank - 1]}">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path class="rim" d={CAP} />
            <circle class="face" cx="20" cy="20" r="12.6" />
            <path class="shine" d="M12.4 16.2a8.6 8.6 0 0 1 6-5.6" />
          </svg>
          <span class="num">{r.rank}</span>
        </span>
      {:else}
        <span class="plain">{r.rank}</span>
      {/if}
    </td>
    <th scope="row" class="who">
      <span class="player">
        <span class="flag" role="img" title={country} aria-label={country}>{flagOf(r.flag)}</span>
        <bdi class="name">{r.name}</bdi>
        {#if r.you}<span class="me">(คุณ)</span>{/if}
      </span>
    </th>
    <td class="pts">{formatNumber(r.shopPoints)}</td>
  </tr>
{/snippet}

<section class="leaderboard" class:solid={settings.lowGraphics} data-testid="screen-leaderboard">
  <div class="sheet">
    <header class="head">
      <h1 id="{uid}-title" class="title" tabindex="-1" bind:this={heading}>อันดับร้านเด็ด</h1>
      <Button variant="secondary" onclick={onBack}>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>กลับ
      </Button>
    </header>

    <div class="loading" class:on={load.kind === 'loading'} role="status">
      {#if load.kind === 'loading'}
        <span class="spinner" aria-hidden="true"></span>กำลังโหลด…
      {/if}
    </div>

    {#if load.kind === 'error'}
      <div class="failed" role="alert">
        <p class="what">โหลดอันดับไม่สำเร็จ</p>
        {#if load.reason}<p class="why">{load.reason}</p>{/if}
        <Button variant="secondary" onclick={fetchBoard}>ลองใหม่</Button>
      </div>
    {:else if load.kind === 'ready'}
      {#if load.board.rows.length === 0}
        <div class="empty">
          <svg viewBox="0 0 40 40" aria-hidden="true"><path class="rim" d={CAP} /><circle class="face" cx="20" cy="20" r="12.6" /></svg>
          <p>ยังไม่มีใครซื้อของในร้านเลย</p>
        </div>
      {:else}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <div class="scroll" role="region" aria-labelledby="{uid}-title" tabindex="0">
          <table class="table">
            {@render headers(false)}
            <tbody>
              {#each load.board.rows as r (r.rank)}{@render row(r)}{/each}
            </tbody>
          </table>
        </div>
      {/if}

      {#if outside}
        <section class="mine" aria-labelledby="{uid}-mine">
          <h2 id="{uid}-mine" class="mine-title">อันดับของคุณ</h2>
          <table class="table">
            {@render headers(true)}
            <tbody>{@render row(outside)}</tbody>
          </table>
        </section>
      {:else if load.board.me === null}
        <p class="hint">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8zM8.5 9V7a3.5 3.5 0 0 1 7 0v2" /></svg>
          ซื้อของในร้านค้าเพื่อขึ้นอันดับ
        </p>
      {/if}
    {/if}
  </div>
</section>

<style>
  .leaderboard {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: grid;
    place-items: center;
    padding: 24px;
    box-sizing: border-box;
    color: var(--ink);
    font-family: var(--font);
    background: radial-gradient(ellipse at 50% 60%, rgba(43, 45, 66, 0) 40%, rgba(43, 45, 66, 0.22));
  }
  .sheet {
    width: min(720px, 100%);
    max-height: calc(100dvh - 48px);
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    padding: 24px 28px 26px;
    border-radius: 32px;
    background: rgba(255, 252, 246, 0.93);
    -webkit-backdrop-filter: blur(24px) saturate(1.2);
    backdrop-filter: blur(24px) saturate(1.2);
    box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
  }
  .solid .sheet {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 8px;
  }
  .title {
    margin: 0;
    font-size: 2.25rem;
    font-weight: 700;
    line-height: 1.3;
    text-shadow: 0 3px 0 rgba(255, 182, 39, 0.55);
  }
  .title:focus { outline: none; }
  .icon {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .loading {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
    color: var(--ink-soft);
    font-weight: 600;
    line-height: 1.5;
  }
  .loading.on { padding: 56px 0; }
  .spinner {
    width: 18px;
    height: 18px;
    flex: none;
    box-sizing: border-box;
    border-radius: 50%;
    border: 2.5px solid rgba(43, 45, 66, 0.18);
    border-top-color: var(--strawberry);
    animation: spin 800ms linear infinite;
  }
  @keyframes spin {
    to { transform: rotate(360deg); }
  }

  .failed {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    margin: 12px 0 4px;
    padding: 28px 20px;
    border-radius: 20px;
    background: #ffe3e7;
    color: #9e1f36;
    text-align: center;
  }
  .failed p { margin: 0; line-height: 1.5; }
  .what { font-size: 1.125rem; font-weight: 700; }
  .why { font-size: 0.9375rem; font-weight: 500; }
  .failed :global(.btn) { margin-top: 10px; }

  .empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 36px 0 28px;
    color: var(--ink-soft);
  }
  .empty svg { width: 64px; height: 64px; }
  .empty .rim { fill: rgba(43, 45, 66, 0.07); stroke: rgba(43, 45, 66, 0.16); stroke-width: 1; stroke-linejoin: round; }
  .empty .face { fill: rgba(255, 255, 255, 0.7); }
  .empty p {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.5;
  }

  .scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    margin: 0 -8px;
    padding: 0 8px 6px;
    border-radius: 16px;
    scrollbar-width: thin;
    scrollbar-color: rgba(43, 45, 66, 0.28) transparent;
  }
  .scroll:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 2px;
  }
  .table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
  }
  thead th {
    position: sticky;
    top: 0;
    z-index: 1;
    padding: 10px 14px 8px;
    background: #fffcf6;
    border-bottom: 1.5px solid rgba(43, 45, 66, 0.1);
    color: var(--ink-soft);
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.5;
    text-align: left;
  }
  .silent th {
    height: 0;
    padding: 0;
    border: 0;
  }
  tbody td, tbody th {
    padding: 7px 14px;
    border-bottom: 1px solid rgba(43, 45, 66, 0.06);
    font-weight: 500;
    line-height: 1.5;
    text-align: left;
    vertical-align: middle;
  }
  tbody tr:last-child > * { border-bottom: 0; }
  th.rank, td.rank {
    width: 64px;
    text-align: center;
  }
  th.pts, td.pts {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  td.pts {
    font-size: 1.125rem;
    font-weight: 700;
  }
  .player {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }
  .player .flag {
    flex: none;
    font-size: 1.6rem;
    line-height: 1;
  }
  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 1.0625rem;
    font-weight: 600;
  }
  .me {
    flex: none;
    color: #3b3fc4;
    font-weight: 700;
  }
  .plain {
    color: var(--ink-soft);
    font-size: 1.0625rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  tr.you > * { background: rgba(91, 95, 239, 0.13); border-bottom-color: transparent; }
  tr.you > :first-child { border-radius: 14px 0 0 14px; box-shadow: inset 4px 0 0 var(--berry); }
  tr.you > :last-child { border-radius: 0 14px 14px 0; }

  .medal {
    --rim: #e0a100;
    --face: #ffd24a;
    --edge: #c98f00;
    --on: #5a3b00;
    position: relative;
    display: inline-grid;
    place-items: center;
    width: 40px;
    height: 40px;
    vertical-align: middle;
  }
  .medal.silver { --rim: #a9b0c0; --face: #e6e9f0; --edge: #8f97a8; --on: var(--ink); }
  .medal.bronze { --rim: #b8693a; --face: #eaa576; --edge: #9c5528; --on: #4a2208; }
  .medal svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    overflow: visible;
    filter: drop-shadow(0 2px 0 rgba(43, 45, 66, 0.16));
  }
  .medal .rim { fill: var(--rim); stroke: var(--rim); stroke-width: 1.2; stroke-linejoin: round; }
  .medal .face { fill: var(--face); stroke: var(--edge); stroke-width: 1.1; }
  .medal .shine { fill: none; stroke: rgba(255, 255, 255, 0.8); stroke-width: 1.8; stroke-linecap: round; }
  .medal .num {
    position: relative;
    color: var(--on);
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }

  .mine {
    flex: none;
    margin-top: 10px;
    padding-top: 12px;
    border-top: 2px dashed rgba(43, 45, 66, 0.14);
  }
  .mine-title {
    margin: 0 0 6px 14px;
    color: var(--ink-soft);
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.5;
  }
  .hint {
    flex: none;
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 14px 0 0;
    padding: 10px 16px;
    border-radius: 14px;
    background: rgba(255, 182, 39, 0.18);
    color: #8a4b00;
    font-weight: 600;
    line-height: 1.5;
  }
  .hint svg {
    flex: none;
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
