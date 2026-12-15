<script module lang="ts">
  const DROPS = Array.from({ length: 12 }, (_, i) => ({
    a: i * 30 + (i % 2 ? 11 : -4),
    d: 42 + ((i * 7) % 4) * 7,
    s: 6 + ((i * 5) % 3) * 2.5,
    shade: i % 3,
  }));
</script>

<script lang="ts">
  import type { IngredientId, ShopItem } from '@pun-puan/shared';
  import IngredientChip from '../components/IngredientChip.svelte';
  import { formatNumber } from '../lib/format';
  import { motion } from '../lib/settings.svelte';
  import Button from '../ui/Button.svelte';
  import Coin from '../ui/Coin.svelte';
  import ItemArt from './ItemArt.svelte';
  import { tintOf, type CardAct, type CardButton, type ItemState } from './shopView';

  interface Props {
    item: ShopItem;
    state: ItemState;
    buttons: readonly CardButton[];
    busy: boolean;
    previewing: boolean;
    short: number;
    celebrate: number;
    onAct: (act: CardAct) => void;
  }
  let { item, state, buttons, busy, previewing, short, celebrate, onAct }: Props = $props();

  const uid = $props.id();
  const titleId = `${uid}-title`;
  const tint = $derived(tintOf(item));
  const has = $derived(state === 'owned' || state === 'equipped');
  const party = $derived(celebrate > 0 && !motion.reduced);
  const wide = $derived(item.kind === 'skin' && buttons.length > 1);

  function look(b: CardButton): { variant: 'primary' | 'secondary'; cls: string } {
    switch (b.act) {
      case 'buy': return { variant: 'primary', cls: 'act buy' };
      case 'equip': return { variant: 'primary', cls: 'act use' };
      case 'unequip': return { variant: 'secondary', cls: 'act plain' };
      case 'preview': return { variant: 'secondary', cls: 'act plain' };
      case 'unpreview': return { variant: 'secondary', cls: 'act peeking' };
      default: return { variant: 'secondary', cls: state === 'locked' ? 'note lock' : state === 'poor' ? 'note' : 'note ok' };
    }
  }
</script>

{#snippet meta()}
  <p class="meta">
    {#if item.price > 0}
      <span class="tag">ราคา <Coin /> {formatNumber(item.price)}</span>
      <span class="pts">+{formatNumber(item.points)} แต้มร้าน</span>
    {:else}
      <span class="free">ธีมเริ่มต้น</span>
    {/if}
  </p>
{/snippet}

{#snippet controls()}
  {#if state === 'poor' && short > 0}<span class="short">ขาดอีก {formatNumber(short)} เหรียญ</span>{/if}
  <div class="actions">
    {#each buttons as b, i (i)}
      {@const st = look(b)}
      <Button
        size="sm"
        variant={st.variant}
        class={st.cls}
        disabled={busy || b.act === null}
        aria-describedby={titleId}
        onclick={() => {
          if (b.act) onAct(b.act);
        }}
      >
        {#if b.act === 'preview'}
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></svg>
        {:else if b.act === 'unpreview'}
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" /><path d="M4 20L20 4" /></svg>
        {:else if b.act === null && state === 'locked'}
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
        {:else if b.act === null && has}
          <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4 4 9-9.5" /></svg>
        {/if}
        {b.label}
      </Button>
    {/each}
  </div>
{/snippet}

<article
  class="card {item.kind}"
  class:locked={state === 'locked'}
  class:inuse={state === 'equipped'}
  class:previewing
  aria-labelledby={titleId}
  data-item={item.id}
  tabindex="-1"
  style:--tint={tint}
>
  <div class="tile">
    {#key celebrate}
      <div class="pic" class:pop={party}><ItemArt id={item.id} /></div>
    {/key}
    {#if has}
      {#key celebrate}
        <span class="sticker" class:stamp={party} aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" /></svg>
        </span>
      {/key}
    {:else if state === 'locked'}
      <span class="padlock" aria-hidden="true">
        <svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="3" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>
      </span>
    {/if}
    {#if party}
      {#key celebrate}
        <span class="burst" aria-hidden="true">
          {#each DROPS as d, i (i)}
            <i class="drop s{d.shade}" style:--a="{d.a}deg" style:--d="{d.d}px" style:--s="{d.s}px"></i>
          {/each}
        </span>
      {/key}
    {/if}
  </div>

  <div class="body">
    <h2 class="name" id={titleId}>
      {#if item.kind === 'ingredient'}
        <IngredientChip id={item.id.slice('ing:'.length) as IngredientId} />
      {:else}
        {item.nameTh}
      {/if}
    </h2>
    <p class="desc">{item.descTh}</p>
    {#if wide}
      {@render meta()}
    {:else}
      <div class="foot">{@render meta()}{@render controls()}</div>
    {/if}
  </div>
  {#if wide}
    <div class="foot full">{@render controls()}</div>
  {/if}
</article>

<style>
  .card {
    position: relative;
    display: grid;
    grid-template-columns: 80px minmax(0, 1fr);
    gap: 14px;
    padding: 14px 14px 14px 12px;
    border: 2px solid rgba(43, 45, 66, 0.06);
    border-radius: 22px;
    background: rgba(255, 255, 255, 0.9);
    box-shadow: 0 4px 0 rgba(43, 45, 66, 0.08), 0 10px 22px rgba(43, 45, 66, 0.07);
    color: var(--ink);
    outline: none;
  }
  .card:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 3px;
  }
  .card.skin { grid-template-columns: 108px minmax(0, 1fr); }

  .inuse {
    border-color: rgba(61, 220, 151, 0.75);
    background: linear-gradient(160deg, #fff 40%, #eafbf2);
  }
  .previewing {
    border-color: var(--berry);
    box-shadow: 0 0 0 4px rgba(91, 95, 239, 0.16), 0 4px 0 rgba(43, 45, 66, 0.08);
  }
  .locked {
    border-style: dashed;
    border-color: rgba(43, 45, 66, 0.18);
    background: rgba(255, 255, 255, 0.55);
    box-shadow: none;
  }

  .tile {
    position: relative;
    align-self: start;
    display: grid;
    place-items: center;
    width: 80px;
    height: 80px;
    border-radius: 20px;
    background:
      radial-gradient(circle at 50% 38%, color-mix(in srgb, var(--tint) 9%, #fff) 0 52%, transparent 72%),
      color-mix(in srgb, var(--tint) 24%, #fff8ee);
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--tint) 26%, transparent), inset 0 -4px 0 color-mix(in srgb, var(--tint) 14%, transparent);
  }
  .pic {
    width: 62px;
    height: 62px;
  }
  .skin .tile {
    width: 108px;
    height: 80px;
    border-radius: 16px;
  }
  .skin .pic {
    width: 100%;
    height: 100%;
    overflow: hidden;
    border-radius: 16px;
    box-shadow: inset 0 0 0 1.5px rgba(43, 45, 66, 0.08);
  }
  .locked .pic { filter: grayscale(0.85) opacity(0.55); }

  .sticker, .padlock {
    position: absolute;
    display: grid;
    place-items: center;
    border: 2.5px solid #fff;
    border-radius: 50%;
    box-shadow: 0 2px 0 rgba(43, 45, 66, 0.18);
  }
  .sticker {
    top: -8px;
    right: -8px;
    width: 26px;
    height: 26px;
    background: #1fae6c;
    transform: rotate(-10deg);
  }
  .padlock {
    right: -6px;
    bottom: -6px;
    width: 24px;
    height: 24px;
    background: var(--ink-soft);
  }
  .sticker svg, .padlock svg {
    width: 15px;
    height: 15px;
    fill: none;
    stroke: #fff;
    stroke-width: 3;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .padlock svg { stroke-width: 2.4; }

  .pop { animation: pop 520ms cubic-bezier(0.2, 0.9, 0.3, 1.4); }
  .stamp { animation: stamp 560ms cubic-bezier(0.2, 0.9, 0.3, 1.3) 140ms both; }
  .burst {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .drop {
    position: absolute;
    top: 50%;
    left: 50%;
    width: var(--s);
    height: var(--s);
    margin: calc(var(--s) / -2) 0 0 calc(var(--s) / -2);
    border-radius: 50%;
    background: var(--tint);
    opacity: 0;
    animation: splash 680ms cubic-bezier(0.15, 0.75, 0.3, 1) forwards;
  }
  .drop.s1 { background: color-mix(in srgb, var(--tint) 50%, #fff); }
  .drop.s2 { background: #fff; box-shadow: inset 0 0 0 2px var(--tint); }
  @keyframes pop {
    0% { transform: scale(1); }
    28% { transform: scale(0.84, 0.9); }
    62% { transform: scale(1.16); }
    100% { transform: scale(1); }
  }
  @keyframes stamp {
    0% { opacity: 0; transform: scale(2.6) rotate(-45deg); }
    55% { opacity: 1; transform: scale(0.84) rotate(-4deg); }
    100% { opacity: 1; transform: scale(1) rotate(-10deg); }
  }
  @keyframes splash {
    0% { opacity: 1; transform: rotate(var(--a)) translateY(-16px) scale(0.4); }
    65% { opacity: 1; }
    100% { opacity: 0; transform: rotate(var(--a)) translateY(calc(var(--d) * -1)) scale(1); }
  }

  .body { min-width: 0; }
  .name {
    margin: 0;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.35;
  }
  .name :global(.chip) {
    padding: 0;
    background: none;
    font-size: 1.0625rem;
    gap: 0.45em;
  }
  .locked .name { color: #4a4c66; }
  .desc {
    margin: 2px 0 0;
    font-size: 0.8125rem;
    line-height: 1.55;
    color: var(--ink-soft);
  }
  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 10px;
    margin-top: 8px;
  }
  .foot.full {
    grid-column: 1 / -1;
    margin-top: -4px;
  }
  .body > .meta { margin-top: 8px; }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 0.8125rem;
    line-height: 1.35;
  }
  .tag {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 11px 3px 17px;
    border-radius: 3px 999px 999px 3px;
    background: #ffefbf;
    color: #6e4a00;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    clip-path: polygon(8px 0, 100% 0, 100% 100%, 8px 100%, 0 50%);
  }
  .tag::before {
    content: '';
    position: absolute;
    top: 50%;
    left: 7px;
    width: 5px;
    height: 5px;
    margin-top: -2.5px;
    border-radius: 50%;
    background: #fff;
  }
  .pts, .free {
    padding: 3px 10px;
    border-radius: 999px;
    font-weight: 700;
  }
  .pts {
    background: rgba(91, 95, 239, 0.12);
    color: #3b3fc4;
  }
  .free {
    background: rgba(61, 220, 151, 0.18);
    color: #11683f;
  }
  .short {
    color: #b4233c;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.35;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    margin-left: auto;
  }
  .ico {
    width: 15px;
    height: 15px;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .actions :global(.btn.buy) {
    --act-bg: linear-gradient(105deg, var(--mango) 0%, #ff8a4d 48%, var(--strawberry) 100%);
    --act-fg: var(--ink);
    --act-lip: #d9465e;
  }
  .actions :global(.btn.use) {
    --bg: linear-gradient(105deg, #7debb9 0%, var(--mint) 100%);
    --lip: #1f9e66;
    --act-bg: linear-gradient(105deg, #7debb9 0%, var(--mint) 100%);
    --act-fg: var(--ink);
    --act-lip: #1f9e66;
  }
  .actions :global(.btn.plain) {
    --act-bg: rgba(255, 255, 255, 0.94);
    --act-fg: var(--ink);
    --act-lip: rgba(43, 45, 66, 0.17);
  }
  .actions :global(.btn.peeking) {
    --bg: var(--berry);
    --fg: #fff;
    --lip: #3b3fc4;
    --act-bg: var(--berry);
    --act-fg: #fff;
    --act-lip: #3b3fc4;
  }
  .actions :global(.btn.note.ok:disabled) {
    --bg: rgba(61, 220, 151, 0.16);
    --fg: #11683f;
    box-shadow: inset 0 0 0 1.5px rgba(61, 220, 151, 0.5);
  }
  .actions :global(.btn.note.lock:disabled) {
    --bg: rgba(43, 45, 66, 0.05);
    --fg: var(--ink-soft);
    box-shadow: inset 0 0 0 1.5px rgba(43, 45, 66, 0.16);
  }
</style>
