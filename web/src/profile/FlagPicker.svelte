<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { bestMatch, countryName, flagOf, searchCountries } from './countries';

  interface Props {
    value: string;
    onChange: (code: string) => void;
    label?: string;
    disabled?: boolean;
  }
  let { value, onChange, label = 'ประเทศ', disabled = false }: Props = $props();

  const uid = $props.id();
  const labelId = `${uid}-label`;
  const inputId = `${uid}-search`;
  const listId = `${uid}-list`;
  const optionId = (code: string) => `${uid}-opt-${code}`;
  const PAGE = 8;

  let query = $state('');
  const results = $derived(searchCountries(query));
  let active = $state(-1);
  const activeId = $derived(active >= 0 && active < results.length ? optionId(results[active].code) : undefined);
  const searching = $derived(query.trim() !== '');
  const found = $derived(!searching ? '' : results.length === 0 ? 'ไม่พบประเทศที่ค้นหา' : `พบ ${results.length} ประเทศ`);

  let list: HTMLDivElement | undefined = $state();

  const indexOf = (code: string) => results.findIndex((c) => c.code === code);

  function reveal(i: number, center = false) {
    const el = list?.children[i];
    if (!list || !(el instanceof HTMLElement)) return;
    const top = el.offsetTop;
    const bottom = top + el.offsetHeight;
    if (center) list.scrollTop = top - (list.clientHeight - el.offsetHeight) / 2;
    else if (top < list.scrollTop + 6) list.scrollTop = top - 6;
    else if (bottom > list.scrollTop + list.clientHeight - 6) list.scrollTop = bottom - list.clientHeight + 6;
  }

  $effect(() => {
    const v = value;
    untrack(() => {
      const i = indexOf(v);
      if (i >= 0) active = i;
    });
  });
  $effect(() => {
    void results;
    if (active >= 0) reveal(active);
  });
  onMount(() => reveal(indexOf(value), true));

  function setQuery(q: string) {
    query = q;
    active = q.trim() === '' ? indexOf(value) : bestMatch(q, results);
    if (list && q.trim() !== '') list.scrollTop = 0;
  }

  function choose(code: string) {
    if (disabled) return;
    active = indexOf(code);
    if (code !== value) onChange(code);
  }

  function move(to: number) {
    if (results.length > 0) active = Math.min(results.length - 1, Math.max(0, to));
  }

  function onOptionKeydown(e: KeyboardEvent, code: string) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    e.stopPropagation();
    choose(code);
  }

  function onKeydown(e: KeyboardEvent) {
    if (e.isComposing) return;
    switch (e.key) {
      case 'ArrowDown': e.preventDefault(); move(active + 1); break;
      case 'ArrowUp': e.preventDefault(); move(active - 1); break;
      case 'PageDown': e.preventDefault(); move(Math.max(active, 0) + PAGE); break;
      case 'PageUp': e.preventDefault(); move(active - PAGE); break;
      case 'Enter':
        e.preventDefault();
        if (active >= 0 && active < results.length) choose(results[active].code);
        break;
      case 'Escape':
        if (query !== '') {
          e.preventDefault();
          e.stopPropagation();
          setQuery('');
        }
        break;
    }
  }
</script>

<div class="picker" class:disabled>
  <div class="head">
    <label id={labelId} for={inputId} class="label">{label}</label>
    <span class="current" data-testid="flag-current" aria-live="polite">
      <span class="flag" aria-hidden="true">{flagOf(value)}</span> {countryName(value)}
    </span>
  </div>

  <div class="search">
    <svg class="glass" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 4.5 4.5" /></svg>
    <input
      id={inputId}
      type="text"
      role="combobox"
      placeholder="ค้นหาประเทศ"
      autocomplete="off"
      spellcheck="false"
      aria-controls={listId}
      aria-expanded="true"
      aria-autocomplete="list"
      aria-activedescendant={activeId}
      {disabled}
      value={query}
      oninput={(e) => setQuery(e.currentTarget.value)}
      onkeydown={onKeydown}
    />
  </div>

  <div class="well">
    <div
      class="list"
      id={listId}
      role="listbox"
      aria-labelledby={labelId}
      aria-activedescendant={activeId}
      tabindex="-1"
      bind:this={list}
      onkeydown={onKeydown}
    >
      {#each results as c, i (c.code)}
        <div
          id={optionId(c.code)}
          class="option"
          class:selected={c.code === value}
          class:active={i === active}
          class:pinned={i === 0 && !searching}
          role="option"
          aria-selected={c.code === value}
          aria-disabled={disabled || undefined}
          tabindex="-1"
          data-code={c.code}
          onmousedown={(e) => e.preventDefault()}
          onclick={() => choose(c.code)}
          onkeydown={(e) => onOptionKeydown(e, c.code)}
        >
          <span class="flag" aria-hidden="true">{c.emoji}</span> <span class="name">{c.nameTh}</span>
          {#if c.code === value}
            <svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4 4 9-9" /></svg>
          {/if}
        </div>
      {/each}
    </div>
    {#if results.length === 0}
      <p class="empty" aria-hidden="true">ไม่พบประเทศที่ค้นหา</p>
    {/if}
  </div>

  <p class="sr" role="status">{found}</p>
</div>

<style>
  .picker {
    display: flex;
    flex-direction: column;
    gap: 8px;
    min-width: 0;
  }
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 32px;
  }
  .label {
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.5;
  }
  .current {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    padding: 2px 12px 2px 8px;
    border-radius: 999px;
    background: rgba(91, 95, 239, 0.12);
    color: #3b3fc4;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.6;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .current .flag { font-size: 1.2em; line-height: 1; }

  .search { position: relative; }
  .glass {
    position: absolute;
    left: 14px;
    top: 50%;
    width: 20px;
    height: 20px;
    transform: translateY(-50%);
    fill: none;
    stroke: var(--ink-soft);
    stroke-width: 2.2;
    stroke-linecap: round;
    pointer-events: none;
  }
  input {
    width: 100%;
    box-sizing: border-box;
    height: 46px;
    padding: 0 14px 0 42px;
    border: 0;
    border-radius: 14px;
    background: #fff;
    box-shadow: inset 0 0 0 2px rgba(43, 45, 66, 0.12), 0 2px 0 rgba(43, 45, 66, 0.05);
    color: var(--ink);
    font: 500 1rem / 1.4 var(--font);
  }
  input::placeholder { color: #6f7289; opacity: 1; }
  input:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 2px;
  }
  input:disabled { background: #f4efe6; }

  .well {
    position: relative;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.7);
    box-shadow: inset 0 0 0 1.5px rgba(43, 45, 66, 0.08), inset 0 2px 8px rgba(43, 45, 66, 0.06);
    overflow: hidden;
  }
  .list {
    position: relative;
    height: var(--list-h, 232px);
    box-sizing: border-box;
    padding: 6px;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: rgba(43, 45, 66, 0.28) transparent;
    outline: none;
  }
  .option {
    position: relative;
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 42px;
    padding: 0 12px;
    border-radius: 12px;
    color: var(--ink);
    font-size: 1rem;
    line-height: 1.4;
    cursor: pointer;
    user-select: none;
  }
  .option .flag {
    flex: none;
    font-size: 1.45rem;
    line-height: 1;
  }
  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .option:hover { background: rgba(43, 45, 66, 0.05); }
  .option.selected {
    background: rgba(91, 95, 239, 0.14);
    color: #3b3fc4;
    font-weight: 700;
  }
  .picker:focus-within .option.active { box-shadow: inset 0 0 0 2px var(--berry); }
  .tick {
    flex: none;
    width: 18px;
    height: 18px;
    margin-left: auto;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .option.pinned { margin-bottom: 9px; }
  .option.pinned::after {
    content: '';
    position: absolute;
    left: 10px;
    right: 10px;
    bottom: -5px;
    border-bottom: 1.5px dashed rgba(43, 45, 66, 0.16);
  }
  .empty {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    margin: 0;
    padding: 16px;
    color: var(--ink-soft);
    font-weight: 600;
    line-height: 1.5;
    text-align: center;
  }

  .disabled .option { cursor: default; }
  .disabled .well { opacity: 0.6; }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    margin: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
