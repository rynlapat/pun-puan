<script lang="ts">
  import { ERROR_TH, type ItemId, type ItemKind, type Profile, type ProfileRes, type ShopItem } from '@pun-puan/shared';
  import { onDestroy, onMount, tick } from 'svelte';
  import { ApiFail, api } from '../lib/api';
  import { formatNumber } from '../lib/format';
  import { motion, settings } from '../lib/settings.svelte';
  import type { SceneLook } from '../scene/types';
  import ShopItemCard from '../shop/ShopItemCard.svelte';
  import { countUp } from '../shop/countUp.svelte';
  import { TABS, cardButtons, coinsShort, itemState, itemsOf, previewLook, type CardAct } from '../shop/shopView';
  import Button from '../ui/Button.svelte';
  import CoinBadge from '../ui/CoinBadge.svelte';

  interface Props {
    profile: Profile;
    onProfile: (p: Profile) => void;
    onPreview: (look: SceneLook | null) => void;
    onBack: () => void;
  }
  let { profile, onProfile, onPreview, onBack }: Props = $props();

  const uid = $props.id();
  let tab = $state<ItemKind>('ingredient');
  let busy = $state(false);
  let previewing = $state.raw<ShopItem | null>(null);
  let toast = $state.raw<{ text: string; tone: 'ok' | 'error'; n: number } | null>(null);
  let bought = $state.raw<{ id: ItemId; n: number } | null>(null);
  let seq = 0;

  let heading: HTMLHeadingElement | undefined = $state();
  let list: HTMLDivElement | undefined = $state();
  const tabEls: HTMLButtonElement[] = $state([]);

  const items = $derived(itemsOf(tab));
  const party = $derived(bought !== null && !motion.reduced);
  const coinsShown = countUp(() => profile.coins);
  const pointsShown = countUp(() => profile.shopPoints);

  onMount(() => heading?.focus({ preventScroll: true }));

  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  function say(text: string, tone: 'ok' | 'error' = 'ok') {
    toast = { text, tone, n: ++seq };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (toast = null), tone === 'error' ? 6000 : 4000);
  }
  onDestroy(() => clearTimeout(toastTimer));

  function startPreview(item: ShopItem) {
    const look = previewLook(profile, item);
    if (!look) return;
    previewing = item;
    onPreview(look);
  }

  function stopPreview() {
    previewing = null;
    onPreview(null);
  }

  function closePeek() {
    const item = previewing;
    stopPreview();
    if (item) void refocus(item);
  }

  const equipText = (item: ShopItem, on: boolean): string =>
    item.kind === 'skin' ? `เปลี่ยนเป็น ${item.nameTh} แล้ว` : on ? `วาง ${item.nameTh} ในร้านแล้ว` : `เก็บ ${item.nameTh} แล้ว`;

  async function act(item: ShopItem, what: CardAct) {
    if (what === 'preview') return startPreview(item);
    if (what === 'unpreview') return stopPreview();
    if (busy) return;
    const from = document.activeElement;
    busy = true;
    try {
      const res: ProfileRes = what === 'buy' ? await api.buy(item.id) : await api.equip(item.id, what === 'equip');
      onProfile(res.profile);
      if (previewing) {
        if (what === 'buy' && previewing.id === item.id) stopPreview();
        else onPreview(previewLook(res.profile, previewing));
      }
      if (what === 'buy') {
        bought = { id: item.id, n: ++seq };
        say(`ซื้อ ${item.nameTh} แล้ว! +${formatNumber(item.points)} แต้มร้าน`);
      } else {
        say(equipText(item, what === 'equip'));
      }
    } catch (e) {
      say(e instanceof ApiFail ? e.message : ERROR_TH.internal, 'error');
      if (e instanceof ApiFail && e.status >= 400 && e.status < 500 && e.status !== 401) await reload();
    } finally {
      busy = false;
      await refocus(item, from);
    }
  }

  async function reload() {
    try {
      const fresh = (await api.me()).profile;
      onProfile(fresh);
      if (previewing) onPreview(previewLook(fresh, previewing));
    } catch {
    }
  }

  async function refocus(item: ShopItem, from: Element | null = null) {
    await tick();
    const active = document.activeElement;
    if (active && active !== document.body && active !== from) return;
    (list?.querySelector<HTMLElement>(`[data-item="${item.id}"]`) ?? heading)?.focus({ preventScroll: true });
  }

  function back() {
    if (busy) return;
    previewing = null;
    onPreview(null);
    onBack();
  }

  function selectTab(kind: ItemKind) {
    if (tab === kind) return;
    tab = kind;
    if (list) list.scrollTop = 0;
  }

  function onTabKey(e: KeyboardEvent) {
    const i = TABS.findIndex((t) => t.kind === tab);
    const last = TABS.length - 1;
    const next =
      e.key === 'ArrowRight' ? (i === last ? 0 : i + 1)
      : e.key === 'ArrowLeft' ? (i === 0 ? last : i - 1)
      : e.key === 'Home' ? 0
      : e.key === 'End' ? last
      : -1;
    if (next < 0) return;
    e.preventDefault();
    selectTab(TABS[next]!.kind);
    tabEls[next]?.focus();
  }

  function onWindowKey(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || busy) return;
    e.preventDefault();
    back();
  }
</script>

<svelte:window onkeydown={onWindowKey} />

<div class="shop" class:solid={settings.lowGraphics} class:busy data-testid="screen-shop">
  <div class="front">
    {#if previewing}
      <p class="peek">
        <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></svg>
        <span>กำลังดูตัวอย่าง <strong>{previewing.nameTh}</strong></span>
        <button type="button" class="peek-close" disabled={busy} aria-label="เลิกดูตัวอย่าง {previewing.nameTh}" onclick={closePeek}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
        </button>
      </p>
    {/if}
    <div class="toast-slot" role="status" aria-live="polite">
      {#if toast}
        {#key toast.n}
          <p class="toast {toast.tone}">
            <span class="badge" aria-hidden="true">
              {#if toast.tone === 'ok'}
                <svg viewBox="0 0 24 24"><path d="M5.5 12.5l4 4 9-9.5" /></svg>
              {:else}
                <svg viewBox="0 0 24 24"><path d="M12 6.5v7M12 17.5v.01" /></svg>
              {/if}
            </span>
            {toast.text}
          </p>
        {/key}
      {/if}
    </div>
  </div>

  <section class="panel" aria-labelledby="{uid}-title">
    <div class="awning-shadow" aria-hidden="true"><div class="awning"></div></div>

    <header class="head">
      <div class="title-row">
        <h1 id="{uid}-title" class="title" tabindex="-1" bind:this={heading}>ร้านค้า</h1>
        <Button variant="secondary" size="sm" class="act back" disabled={busy} aria-keyshortcuts="Escape" onclick={back}>
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6l-6 6 6 6" /></svg>กลับ
        </Button>
      </div>
      <div class="wallet">
        <CoinBadge value={Math.round(coinsShown.current)} />
        {#key bought?.n}
          <span class="points" class:bump={party}>แต้มร้าน {formatNumber(Math.round(pointsShown.current))}</span>
        {/key}
      </div>
    </header>

    <div class="tabs" role="tablist" aria-label="หมวดสินค้า">
      {#each TABS as t, i (t.kind)}
        <button
          type="button"
          role="tab"
          class="tab"
          id="{uid}-tab-{t.kind}"
          aria-selected={tab === t.kind}
          aria-controls="{uid}-panel"
          tabindex={tab === t.kind ? 0 : -1}
          bind:this={tabEls[i]}
          onclick={() => selectTab(t.kind)}
          onkeydown={onTabKey}
        >
          {t.label}
        </button>
      {/each}
    </div>

    <div class="list" role="tabpanel" id="{uid}-panel" aria-labelledby="{uid}-tab-{tab}" aria-busy={busy} bind:this={list}>
      <ul>
        {#each items as item (item.id)}
          {@const state = itemState(profile, item)}
          {@const on = previewing?.id === item.id}
          <li>
            <ShopItemCard
              {item}
              {state}
              buttons={cardButtons(profile, item, on)}
              {busy}
              previewing={on}
              short={state === 'poor' ? coinsShort(profile, item) : 0}
              celebrate={bought?.id === item.id ? bought.n : 0}
              onAct={(what) => act(item, what)}
            />
          </li>
        {/each}
      </ul>
    </div>
  </section>
</div>

<style>
  .shop {
    --panel-w: min(440px, calc(100vw - 32px));
    position: fixed;
    inset: 0;
    z-index: 10;
    pointer-events: none;
    color: var(--ink);
    font-family: var(--font);
  }
  .ico {
    width: 16px;
    height: 16px;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .panel {
    position: absolute;
    top: 16px;
    right: 16px;
    bottom: 16px;
    width: var(--panel-w);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-radius: 28px;
    background: var(--panel);
    -webkit-backdrop-filter: blur(24px) saturate(1.3);
    backdrop-filter: blur(24px) saturate(1.3);
    box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
    pointer-events: auto;
  }
  .solid .panel {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .awning-shadow {
    flex: none;
    filter: drop-shadow(0 3px 0 rgba(217, 70, 94, 0.22));
  }
  .awning {
    height: 26px;
    background: repeating-linear-gradient(90deg, var(--strawberry) 0 22px, #fffaf3 22px 44px);
    -webkit-mask:
      linear-gradient(#000 0 0) top / 100% 15px no-repeat,
      radial-gradient(circle at 11px 0, #000 10.5px, transparent 11px) 0 15px / 22px 11px repeat-x;
    mask:
      linear-gradient(#000 0 0) top / 100% 15px no-repeat,
      radial-gradient(circle at 11px 0, #000 10.5px, transparent 11px) 0 15px / 22px 11px repeat-x;
  }

  .head {
    flex: none;
    padding: 6px 20px 0 22px;
  }
  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .title {
    margin: 0;
    font-size: 1.875rem;
    font-weight: 700;
    line-height: 1.3;
    text-shadow: 0 3px 0 rgba(255, 182, 39, 0.55);
  }
  .title:focus { outline: none; }
  .wallet {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 6px;
  }
  .points {
    display: inline-block;
    padding: 0.28em 0.85em;
    border-radius: 999px;
    background: rgba(91, 95, 239, 0.12);
    color: #3b3fc4;
    font-weight: 700;
    line-height: 1.3;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .bump { animation: bump 520ms cubic-bezier(0.2, 0.9, 0.3, 1.5) 200ms both; }
  @keyframes bump {
    0% { transform: scale(1); }
    40% { transform: scale(1.14); background: rgba(91, 95, 239, 0.24); }
    100% { transform: scale(1); }
  }

  .tabs {
    flex: none;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;
    margin: 14px 18px 0;
    padding: 4px;
    border-radius: 999px;
    background: rgba(43, 45, 66, 0.07);
    box-shadow: inset 0 1px 2px rgba(43, 45, 66, 0.12);
  }
  .tab {
    min-height: 38px;
    padding: 0 6px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--ink-soft);
    font: 600 0.9375rem / 1.3 var(--font);
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 140ms ease, color 140ms ease;
  }
  .tab:hover:not([aria-selected='true']) {
    background: rgba(255, 255, 255, 0.55);
    color: var(--ink);
  }
  .tab[aria-selected='true'] {
    background: #fff;
    color: var(--ink);
    font-weight: 700;
    box-shadow: 0 3px 0 rgba(43, 45, 66, 0.12), 0 4px 10px rgba(43, 45, 66, 0.1);
  }
  .tab:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 2px;
  }

  .list {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 16px 18px 24px;
    scrollbar-width: thin;
    scrollbar-color: rgba(43, 45, 66, 0.25) transparent;
    -webkit-mask-image: linear-gradient(transparent, #000 14px, #000 calc(100% - 18px), transparent);
    mask-image: linear-gradient(transparent, #000 14px, #000 calc(100% - 18px), transparent);
  }
  .list ul {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .front {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    right: calc(var(--panel-w) + 16px);
  }
  .peek {
    position: absolute;
    top: 20px;
    left: 20px;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 5px 5px 5px 14px;
    border-radius: 999px;
    background: var(--berry);
    color: #fff;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.35;
    box-shadow: 0 4px 0 #3b3fc4, 0 10px 24px rgba(59, 63, 196, 0.3);
    pointer-events: auto;
  }
  .peek strong { font-weight: 700; }
  .peek-close {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.2);
    color: #fff;
    cursor: pointer;
  }
  .peek-close:hover:not(:disabled) { background: rgba(255, 255, 255, 0.32); }
  .peek-close:focus-visible {
    outline: 3px solid #fff;
    outline-offset: 2px;
  }
  .peek-close:disabled { opacity: 0.5; cursor: progress; }
  .peek-close svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
  }

  .toast-slot {
    position: absolute;
    right: 0;
    bottom: 28px;
    left: 0;
    display: flex;
    justify-content: center;
    padding: 0 16px;
  }
  .toast {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 10px 22px 10px 10px;
    border-radius: 999px;
    background: #fff;
    color: var(--ink);
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.4;
    box-shadow: 0 5px 0 rgba(43, 45, 66, 0.1), var(--shadow);
    pointer-events: auto;
    animation: toast-in 440ms cubic-bezier(0.2, 0.9, 0.3, 1.3) both;
  }
  .toast.error {
    background: #ffe3e7;
    color: #9e1f36;
  }
  .badge {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    flex: none;
    border-radius: 50%;
    background: #1fae6c;
  }
  .error .badge { background: #d7263d; }
  .badge svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: #fff;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  @keyframes toast-in {
    from { opacity: 0; transform: translateY(16px) scale(0.92); }
  }

  .busy :global(.btn.act:disabled) {
    --bg: var(--act-bg);
    --fg: var(--act-fg);
    cursor: progress;
    box-shadow: 0 var(--lip-h) 0 var(--act-lip), 0 calc(var(--lip-h) + 3px) 12px rgba(43, 45, 66, 0.14);
    animation: wait 240ms ease 300ms both;
  }
  .busy :global(.btn.back) {
    --act-bg: rgba(255, 255, 255, 0.94);
    --act-fg: var(--ink);
    --act-lip: rgba(43, 45, 66, 0.17);
  }
  @keyframes wait {
    to { opacity: 0.6; }
  }
</style>
