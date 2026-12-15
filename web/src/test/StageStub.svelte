<script lang="ts">
  import { onMount } from 'svelte';
  import type { StageProps } from '../scene/types';

  let { look, sim, ingredients, quality, reducedMotion, interactive, shopDocked, onIngredient, onBlender, onNoWebGL }: StageProps = $props();

  onMount(() => {
    if ((globalThis as { __stageNoWebGL?: boolean }).__stageNoWebGL) onNoWebGL?.();
  });
</script>

<div
  data-testid="stage"
  data-mode={sim ? 'play' : 'menu'}
  data-skin={look.skin}
  data-decor={look.decor.join(' ')}
  data-blenders={look.secondBlender ? '2' : '1'}
  data-ingredients={ingredients.join(' ')}
  data-quality={quality}
  data-reduced-motion={String(reducedMotion)}
  data-interactive={String(interactive)}
  data-shop-docked={String(shopDocked)}
>
  <button type="button" data-testid="stage-bin" disabled={!interactive} onclick={() => ingredients[0] && onIngredient?.(ingredients[0])}>bin</button>
  <button type="button" data-testid="stage-blender" disabled={!interactive} onclick={() => onBlender?.(0)}>blender</button>
</div>
