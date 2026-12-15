<script lang="ts">
  import { ingredient, type IngredientId } from '@pun-puan/shared';
  import IngredientChip from '../components/IngredientChip.svelte';
  import { INGREDIENT_KEYS, keyLabel } from '../lib/hotkeys';

  interface Props {
    ingredients: readonly IngredientId[];
    disabled: boolean;
    onIngredient: (id: IngredientId) => void;
  }
  let { ingredients, disabled, onIngredient }: Props = $props();

  const size = $derived(ingredients.length > 8 ? 'sm' : 'md');
  const keyOf = (i: number): string | null => (i < INGREDIENT_KEYS.length ? keyLabel(INGREDIENT_KEYS[i]) : null);
</script>

<div class="bar {size}" role="group" aria-label="วัตถุดิบ">
  {#each ingredients as id, i (id)}
    {@const key = keyOf(i)}
    <button
      type="button"
      class="ing"
      {disabled}
      aria-label={key ? `ใส่${ingredient(id).nameTh} (ปุ่ม ${key})` : `ใส่${ingredient(id).nameTh}`}
      onclick={() => onIngredient(id)}
    >
      {#if key}<kbd aria-hidden="true">{key}</kbd>{/if}
      <IngredientChip {id} {size} />
    </button>
  {/each}
</div>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-content: flex-end;
    gap: 8px;
    padding: 8px;
    border-radius: 26px;
    background: rgba(255, 252, 246, 0.5);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.55), 0 8px 24px rgba(43, 45, 66, 0.12);
  }
  .bar.sm { gap: 6px; }
  .ing {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding: 4px 4px 4px 5px;
    border: 0;
    border-radius: 999px;
    background: #fff;
    color: var(--ink);
    font: inherit;
    cursor: pointer;
    box-shadow: 0 3px 0 rgba(43, 45, 66, 0.16), 0 6px 14px rgba(43, 45, 66, 0.1);
    transition: transform 120ms cubic-bezier(0.3, 0.7, 0.4, 1.5), box-shadow 120ms ease;
  }
  .ing:hover:not(:disabled) { transform: translateY(-2px); }
  .ing:active:not(:disabled) {
    transform: translateY(2px) scale(0.95);
    box-shadow: 0 1px 0 rgba(43, 45, 66, 0.16), 0 2px 6px rgba(43, 45, 66, 0.1);
  }
  .ing:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 3px;
  }
  .ing:disabled {
    cursor: not-allowed;
    opacity: 0.5;
    box-shadow: none;
    filter: saturate(0.5);
  }
  kbd {
    display: inline-grid;
    place-items: center;
    min-width: 1.55em;
    height: 1.55em;
    padding: 0 0.2em;
    box-sizing: border-box;
    border-radius: 7px;
    background: var(--ink);
    color: #fff;
    font: 700 0.75rem / 1 var(--font);
    box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.35);
  }
  .sm kbd { font-size: 0.6875rem; border-radius: 6px; }

  @media (prefers-reduced-motion: reduce) {
    .ing:hover:not(:disabled), .ing:active:not(:disabled) { transform: none; }
  }
</style>
