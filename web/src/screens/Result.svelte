<script lang="ts">
  import { starsFor, type LevelDef, type RunRes, type SimState } from '@pun-puan/shared';
  import { onMount } from 'svelte';
  import { formatNumber } from '../lib/format';
  import { settings } from '../lib/settings.svelte';
  import Button from '../ui/Button.svelte';
  import Coin from '../ui/Coin.svelte';
  import Stars from '../ui/Stars.svelte';

  interface Props {
    level: LevelDef;
    sim: SimState;
    saving: boolean;
    run: RunRes | null;
    error: string | null;
    onRetrySave: () => void;
    onReplay: () => void;
    onNext: (() => void) | null;
    onLevels: () => void;
    onShop: () => void;
  }
  let { level, sim, saving, run, error, onRetrySave, onReplay, onNext, onLevels, onShop }: Props = $props();

  const uid = $props.id();
  const stars = $derived(run?.stars ?? starsFor(level, sim.coins));
  const coins = $derived(run?.acceptedCoins ?? sim.coins);
  const passed = $derived(stars >= 1);

  let heading: HTMLHeadingElement | undefined = $state();
  onMount(() => heading?.focus({ preventScroll: true }));
</script>

<section class="result" data-testid="screen-result" aria-labelledby="{uid}-title">
  <div class="sheet" class:solid={settings.lowGraphics}>
    <div class="hero" class:pass={passed}>
      <p class="lvl">ด่าน {level.id}</p>
      <h1 id="{uid}-title" class="title" class:pass={passed} tabindex="-1" bind:this={heading}>
        {passed ? 'ผ่านด่าน!' : 'ยังไม่ผ่าน'}
      </h1>
      {#if !passed}
        <p class="need">ต้องได้อย่างน้อย {formatNumber(level.targets[0])} เหรียญ</p>
      {/if}
      <div class="stars"><Stars count={stars} size="lg" /></div>
      <p class="total"><Coin />ได้ {formatNumber(coins)} เหรียญ</p>
    </div>

    <div class="side">
      <ul class="receipt">
        <li><span class="k">เสิร์ฟสำเร็จ</span> <span class="v">{formatNumber(sim.served)}</span></li>
        <li><span class="k">ทิป</span> <span class="v">{formatNumber(sim.tips)}</span></li>
        <li><span class="k">ผิดออเดอร์</span> <span class="v">{formatNumber(sim.wrong)}</span></li>
        <li><span class="k">ลูกค้าเดินออก</span> <span class="v">{formatNumber(sim.timedOut)}</span></li>
      </ul>

      <div class="notes" role="status">
        {#if saving}
          <p class="note saving"><span class="spinner" aria-hidden="true"></span>กำลังบันทึก…</p>
        {/if}
        {#if run?.capped}
          <p class="note capped">ระบบปรับเหรียญเป็น {formatNumber(run.acceptedCoins)} ตามเพดานของด่าน</p>
        {/if}
        {#if run && run.newlyUnlocked !== null}
          <p class="note unlocked">ปลดล็อกด่าน {run.newlyUnlocked} แล้ว!</p>
        {/if}
      </div>

      {#if error}
        <div class="error" role="alert">
          <p>{error}</p>
          <Button variant="secondary" size="sm" disabled={saving} onclick={onRetrySave}>ลองอีกครั้ง</Button>
        </div>
      {/if}
    </div>

    <div class="actions">
      <Button variant={onNext ? 'secondary' : 'primary'} size="lg" disabled={saving} onclick={onReplay}>เล่นอีกครั้ง</Button>
      {#if onNext}
        <Button size="lg" disabled={saving} onclick={() => onNext?.()}>ด่านถัดไป</Button>
      {/if}
      <span class="spacer"></span>
      <Button variant="ghost" disabled={saving} onclick={onLevels}>เลือกด่าน</Button>
      <Button variant="ghost" disabled={saving} onclick={onShop}>ร้านค้า</Button>
    </div>
  </div>
</section>

<style>
  .result {
    position: fixed;
    inset: 0;
    z-index: 20;
    display: grid;
    place-items: center;
    padding: 24px;
    box-sizing: border-box;
    overflow-y: auto;
    color: var(--ink);
    font-family: var(--font);
    background: radial-gradient(ellipse at 50% 45%, rgba(43, 45, 66, 0.18), rgba(43, 45, 66, 0.5));
  }
  .sheet {
    width: min(800px, 100%);
    box-sizing: border-box;
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    grid-template-areas: 'hero side' 'actions actions';
    gap: 20px 28px;
    padding: 28px 32px 24px;
    border-radius: 32px;
    background: rgba(255, 252, 246, 0.93);
    -webkit-backdrop-filter: blur(24px) saturate(1.2);
    backdrop-filter: blur(24px) saturate(1.2);
    box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
    animation: rise 320ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both;
  }
  .solid {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  @keyframes rise {
    from { opacity: 0; transform: translateY(18px) scale(0.96); }
  }

  .hero {
    grid-area: hero;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 8px 0 4px;
    border-radius: 24px;
    text-align: center;
  }
  .hero.pass {
    background: radial-gradient(circle at 50% 58%, rgba(255, 182, 39, 0.38), rgba(255, 182, 39, 0) 62%);
  }
  .lvl {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.5;
    color: var(--ink-soft);
  }
  .title {
    margin: 0;
    font-size: 3.25rem;
    font-weight: 700;
    line-height: 1.3;
    color: var(--ink);
    text-shadow:
      0 -2px 0 #fff, 2px 0 0 #fff, -2px 0 0 #fff, 0 2px 0 #fff,
      2px 2px 0 #fff, -2px 2px 0 #fff, 2px -2px 0 #fff, -2px -2px 0 #fff,
      0 7px 0 rgba(43, 45, 66, 0.18);
  }
  .title.pass {
    color: #e8385a;
    text-shadow:
      0 -3px 0 #fff, 3px 0 0 #fff, -3px 0 0 #fff, 0 3px 0 #fff,
      3px 3px 0 #fff, -3px 3px 0 #fff, 3px -3px 0 #fff, -3px -3px 0 #fff,
      0 8px 0 var(--mango), 0 12px 18px rgba(217, 70, 94, 0.3);
  }
  .title:focus { outline: none; }
  .need {
    margin: 2px 0 0;
    font-weight: 600;
    line-height: 1.5;
    color: #9e1f36;
  }
  .stars { margin: 22px 0 8px; }
  .total {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 4px 0 0;
    padding: 6px 18px 6px 12px;
    border-radius: 999px;
    background: #fff;
    box-shadow: inset 0 0 0 2px rgba(245, 183, 0, 0.4), 0 3px 0 rgba(43, 45, 66, 0.08);
    font-size: 1.5rem;
    font-weight: 700;
    line-height: 1.4;
  }

  .side {
    grid-area: side;
    display: flex;
    flex-direction: column;
  }
  .receipt {
    position: relative;
    list-style: none;
    margin: 0 0 10px;
    padding: 16px 20px 18px;
    background: #fff;
    border-radius: 14px 14px 0 0;
    box-shadow: 0 6px 16px rgba(43, 45, 66, 0.1);
  }
  .receipt::after {
    content: '';
    position: absolute;
    left: 0;
    right: 0;
    bottom: -9px;
    height: 10px;
    background:
      linear-gradient(-45deg, transparent 6px, #fff 0) 0 0 / 12px 10px repeat-x,
      linear-gradient(45deg, transparent 6px, #fff 0) 0 0 / 12px 10px repeat-x;
  }
  .receipt li {
    display: flex;
    align-items: baseline;
    gap: 8px;
    padding: 5px 0;
    font-size: 1rem;
    line-height: 1.5;
  }
  .receipt li::after {
    content: '';
    order: 1;
    flex: 1;
    min-width: 16px;
    border-bottom: 2px dotted rgba(43, 45, 66, 0.22);
    transform: translateY(-4px);
  }
  .k { order: 0; color: var(--ink-soft); }
  .v {
    order: 2;
    font-weight: 700;
    font-size: 1.125rem;
    font-variant-numeric: tabular-nums;
  }

  .notes {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .note:first-child { margin-top: 12px; }
  .note {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 8px 14px;
    border-radius: 14px;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.5;
  }
  .saving { background: rgba(43, 45, 66, 0.07); color: var(--ink-soft); }
  .capped { background: rgba(91, 95, 239, 0.12); color: #3b3fc4; }
  .unlocked {
    background: linear-gradient(100deg, rgba(61, 220, 151, 0.28), rgba(61, 220, 151, 0.12));
    color: #0b6b44;
    box-shadow: inset 0 0 0 2px rgba(61, 220, 151, 0.55);
  }
  .spinner {
    width: 16px;
    height: 16px;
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
  .error {
    margin-top: 12px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px 10px 10px 14px;
    border-radius: 14px;
    background: #ffe3e7;
    color: #9e1f36;
  }
  .error p {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.5;
  }

  .actions {
    grid-area: actions;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 12px;
    padding-top: 16px;
    border-top: 1.5px solid rgba(43, 45, 66, 0.08);
  }
  .spacer { flex: 1; }
</style>
