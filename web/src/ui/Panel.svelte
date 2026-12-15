<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { settings } from '../lib/settings.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'class' | 'title' | 'children'> {
    title?: string;
    children: Snippet;
    class?: string;
  }
  let { title, children, class: className = '', ...rest }: Props = $props();
  const uid = $props.id();
  const titleId = `${uid}-title`;
</script>

<section
  {...rest}
  class="panel {className}"
  class:solid={settings.lowGraphics}
  aria-labelledby={title ? titleId : rest['aria-labelledby']}
>
  {#if title}<h2 id={titleId} class="title">{title}</h2>{/if}
  {@render children()}
</section>

<style>
  .panel {
    position: relative;
    box-sizing: border-box;
    padding: 20px 24px;
    border-radius: var(--radius);
    background: var(--panel);
    -webkit-backdrop-filter: var(--blur) saturate(1.3);
    backdrop-filter: var(--blur) saturate(1.3);
    box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
    color: var(--ink);
    font-family: var(--font);
  }
  .solid {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .title {
    margin: 0 0 12px;
    font-size: 1.375rem;
    font-weight: 700;
    line-height: 1.35;
  }
</style>
