<script module lang="ts">
  const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['th'], { type: 'region' }) : null;

  function thaiCountry(code: string): string {
    try {
      return regionNames?.of(code) ?? code;
    } catch {
      return code;
    }
  }

  const toStars = (n: number | undefined): 0 | 1 | 2 | 3 => (n === 1 || n === 2 || n === 3 ? n : 0);
</script>

<script lang="ts">
  import { LEVELS, MAX_LEVEL, flagEmoji, unlockedLevel, type Profile } from '@pun-puan/shared';
  import { onMount } from 'svelte';
  import { formatNumber } from '../lib/format';
  import { motion, settings } from '../lib/settings.svelte';
  import Button from '../ui/Button.svelte';
  import CoinBadge from '../ui/CoinBadge.svelte';
  import Stars from '../ui/Stars.svelte';

  interface Props {
    profile: Profile;
    playDisabled?: boolean;
    onPlay: (levelId: number) => void;
    onNav: (to: 'shop' | 'leaderboard' | 'settings') => void;
  }
  let { profile, playDisabled = false, onPlay, onNav }: Props = $props();

  const uid = $props.id();
  const country = $derived(thaiCountry(profile.flag));
  const unlocked = $derived(unlockedLevel(profile.highestCleared));
  const next = $derived(profile.highestCleared < MAX_LEVEL ? profile.highestCleared + 1 : null);

  let heading: HTMLHeadingElement | undefined = $state();
  onMount(() => heading?.focus({ preventScroll: true }));
</script>

<section class="levels" class:solid={settings.lowGraphics} data-testid="screen-levels" aria-labelledby="{uid}-heading">
  <header class="top">
    <div class="who">
      <p class="hello">สวัสดี {profile.name} <span class="flag" role="img" title={country} aria-label={country}>{flagEmoji(profile.flag)}</span></p>
      <div class="wallet">
        <CoinBadge value={profile.coins} />
        <span class="points">แต้มร้าน {formatNumber(profile.shopPoints)}</span>
      </div>
    </div>
    <nav class="nav" aria-label="เมนูหลัก">
      <Button variant="secondary" onclick={() => onNav('shop')}>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16l-1.2 10.2a2 2 0 0 1-2 1.8H7.2a2 2 0 0 1-2-1.8zM8.5 9V7a3.5 3.5 0 0 1 7 0v2" /></svg>ร้านค้า
      </Button>
      <Button variant="secondary" onclick={() => onNav('leaderboard')}>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0zM7 6H4v1.5A3.5 3.5 0 0 0 7.5 11M17 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8.5 20h7l-1-3h-5z" /></svg>อันดับ
      </Button>
      <Button variant="secondary" onclick={() => onNav('settings')}>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.2" /><circle cx="9" cy="17" r="2.2" /></svg>ตั้งค่า
      </Button>
    </nav>
  </header>

  <div class="board">
    <h1 id="{uid}-heading" class="heading" tabindex="-1" bind:this={heading}>เลือกด่าน</h1>
    {#if playDisabled}
      <p class="note">เบราว์เซอร์นี้แสดงภาพ 3 มิติไม่ได้</p>
    {/if}
    <ol class="grid">
      {#each LEVELS as lv (lv.id)}
        {@const locked = lv.id > unlocked}
        {@const best = toStars(profile.stars[lv.id - 1])}
        <li>
          <button
            type="button"
            class="card"
            class:locked
            class:next={!locked && !playDisabled && lv.id === next}
            class:gold={!locked && best === 3}
            class:still={motion.reduced}
            disabled={locked || playDisabled}
            aria-labelledby="{uid}-name-{lv.id}"
            aria-describedby="{uid}-state-{lv.id} {uid}-goal-{lv.id}"
            onclick={() => onPlay(lv.id)}
          >
            <span class="name" id="{uid}-name-{lv.id}"><span class="word">ด่าน</span> <span class="num">{lv.id}</span></span>
            {#if locked}
              <span class="lock" id="{uid}-state-{lv.id}">
                <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>ล็อกอยู่
              </span>
            {:else}
              <span class="best"><Stars count={best} /><span class="sr" id="{uid}-state-{lv.id}">{best} ดาว</span></span>
            {/if}
            <span class="goal" id="{uid}-goal-{lv.id}">เป้า {formatNumber(lv.targets[0])} เหรียญ</span>
          </button>
        </li>
      {/each}
    </ol>
  </div>
</section>

<style>
  .levels {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    padding: 16px 24px 24px;
    box-sizing: border-box;
    overflow-y: auto;
    color: var(--ink);
    font-family: var(--font);
    background: radial-gradient(ellipse at 50% 60%, rgba(43, 45, 66, 0) 40%, rgba(43, 45, 66, 0.22));
  }

  .top {
    align-self: stretch;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 12px 10px 22px;
    border-radius: 24px;
    background: var(--panel);
    -webkit-backdrop-filter: var(--blur) saturate(1.3);
    backdrop-filter: var(--blur) saturate(1.3);
    box-shadow: 0 8px 24px rgba(43, 45, 66, 0.14), inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  }
  .who {
    display: flex;
    align-items: center;
    gap: 18px;
    min-width: 0;
  }
  .hello {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 700;
    line-height: 1.4;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .flag { font-size: 1.35em; vertical-align: -0.08em; }
  .wallet {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .points {
    padding: 0.28em 0.85em;
    border-radius: 999px;
    background: rgba(91, 95, 239, 0.12);
    color: #3b3fc4;
    font-weight: 700;
    line-height: 1.3;
    white-space: nowrap;
  }
  .nav {
    display: flex;
    gap: 10px;
    flex: none;
  }
  .icon {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .board {
    margin: auto 0;
    width: min(880px, 100%);
    box-sizing: border-box;
    padding: 22px 28px 28px;
    border-radius: 32px;
    background: var(--panel);
    -webkit-backdrop-filter: blur(24px) saturate(1.3);
    backdrop-filter: blur(24px) saturate(1.3);
    box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
  }
  .solid .top, .solid .board {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .heading {
    margin: 0 0 16px;
    font-size: 2.25rem;
    font-weight: 700;
    line-height: 1.3;
    color: var(--ink);
    text-shadow: 0 3px 0 rgba(255, 182, 39, 0.55);
  }
  .heading:focus { outline: none; }
  .note {
    margin: -4px 0 16px;
    padding: 10px 16px;
    border-radius: 14px;
    background: #ffe3e7;
    color: #9e1f36;
    font-weight: 600;
    line-height: 1.5;
  }

  .grid {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 14px;
  }
  .card {
    position: relative;
    width: 100%;
    min-height: 118px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    justify-content: space-between;
    gap: 4px;
    padding: 12px 14px 12px;
    box-sizing: border-box;
    border: 2px solid rgba(43, 45, 66, 0.06);
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.86);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
    box-shadow: 0 4px 0 rgba(43, 45, 66, 0.1), 0 8px 18px rgba(43, 45, 66, 0.08);
    transition: transform 160ms cubic-bezier(0.3, 0.7, 0.4, 1.5), box-shadow 160ms ease;
  }
  .card:hover:not(:disabled) {
    transform: translateY(-3px);
    box-shadow: 0 7px 0 rgba(43, 45, 66, 0.1), 0 14px 24px rgba(43, 45, 66, 0.12);
  }
  .card:active:not(:disabled) {
    transform: translateY(3px) scale(0.97);
    box-shadow: 0 1px 0 rgba(43, 45, 66, 0.1), 0 3px 8px rgba(43, 45, 66, 0.08);
  }
  .card.still:hover:not(:disabled), .card.still:active:not(:disabled) { transform: none; }
  .card:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 3px;
  }

  .name {
    display: flex;
    align-items: baseline;
    gap: 6px;
    line-height: 1.2;
  }
  .word {
    font-size: 0.875rem;
    font-weight: 600;
    color: var(--ink-soft);
  }
  .num {
    font-size: 2.25rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
  .best { font-size: 1.2rem; line-height: 0; }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .goal {
    font-size: 0.8125rem;
    line-height: 1.4;
    color: var(--ink-soft);
  }

  .next {
    border-color: transparent;
    background:
      linear-gradient(#fff, #fff) padding-box,
      linear-gradient(120deg, var(--mango), var(--strawberry)) border-box;
    box-shadow: 0 4px 0 rgba(217, 70, 94, 0.35), 0 10px 24px rgba(255, 93, 115, 0.28);
  }
  .next .num { color: #d7263d; }
  .next::after {
    content: '';
    position: absolute;
    inset: -6px;
    border-radius: 24px;
    border: 3px solid rgba(255, 93, 115, 0.45);
    animation: breathe 1.8s ease-out infinite;
    pointer-events: none;
  }
  .next.still::after { animation: none; opacity: 0.6; }
  @keyframes breathe {
    0% { opacity: 0.9; transform: scale(0.98); }
    100% { opacity: 0; transform: scale(1.06); }
  }

  .gold {
    background: linear-gradient(160deg, #fffaf0, #ffecb0);
    border-color: rgba(245, 183, 0, 0.45);
  }

  .card:disabled { cursor: not-allowed; }
  .locked {
    background: rgba(255, 255, 255, 0.42);
    border-style: dashed;
    border-color: rgba(43, 45, 66, 0.16);
    box-shadow: none;
  }
  .locked .num, .locked .word { color: rgba(43, 45, 66, 0.38); }
  .locked .goal { color: rgba(43, 45, 66, 0.48); }
  .lock {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 10px 2px 6px;
    border-radius: 999px;
    background: rgba(43, 45, 66, 0.08);
    color: var(--ink-soft);
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.5;
  }
  .lock svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linejoin: round;
  }
  .card:disabled:not(.locked) {
    opacity: 0.55;
    box-shadow: none;
  }
</style>
