<script lang="ts">
  import { ingredient, type IngredientId } from '@pun-puan/shared';

  interface Props { id: IngredientId; count?: number; size?: 'sm' | 'md' }
  let { id, count = 1, size = 'md' }: Props = $props();

  const item = $derived(ingredient(id));
  const label = $derived(count > 1 ? `${item.nameTh} ×${count}` : item.nameTh);
</script>

<span class="chip {size}" role="img" aria-label={label}>
  <span class="dot" style:background={item.color}></span>
  <span class="name">{item.nameTh}</span>
  {#if count > 1}<span class="count">×{count}</span>{/if}
</span>

<style>
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.35em;
    padding: 0.2em 0.65em 0.2em 0.35em;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.92);
    color: var(--ink);
    font-family: var(--font);
    line-height: 1.2;
    white-space: nowrap;
  }
  .md { font-size: 0.95rem; }
  .sm { font-size: 0.78rem; }
  .dot {
    width: 0.95em;
    height: 0.95em;
    flex: none;
    border-radius: 50%;
    border: 1px solid var(--ink-soft);
    box-sizing: border-box;
  }
  .count { font-weight: 700; }
</style>
