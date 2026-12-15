<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { motion } from '../lib/settings.svelte';

  type Native = Omit<HTMLButtonAttributes, 'type' | 'disabled' | 'onclick' | 'children' | 'class' | 'aria-label' | 'aria-pressed'>;
  interface Props extends Native {
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    type?: 'button' | 'submit';
    ariaLabel?: string;
    pressed?: boolean;
    onclick?: (e: MouseEvent) => void;
    children: Snippet;
    class?: string;
  }
  let {
    variant = 'primary', size = 'md', disabled = false, type = 'button',
    ariaLabel, pressed, onclick, children, class: className = '', ...rest
  }: Props = $props();
</script>

<button
  {...rest}
  {type}
  {disabled}
  class="btn {variant} {size} {className}"
  class:on={pressed === true}
  class:still={motion.reduced}
  aria-label={ariaLabel}
  aria-pressed={pressed}
  onclick={(e) => onclick?.(e)}
>
  {@render children()}
</button>

<style>
  .btn {
    --bg: linear-gradient(105deg, var(--mango) 0%, #ff8a4d 48%, var(--strawberry) 100%);
    --fg: var(--ink);
    --lip: #d9465e;
    --lip-h: 4px;
    --h: 44px;
    --px: 20px;
    --fs: 1rem;
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.4em;
    min-height: var(--h);
    padding: 0.15em var(--px);
    border: 0;
    border-radius: 999px;
    background: var(--bg);
    color: var(--fg);
    font: 700 var(--fs) / 1.25 var(--font);
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    box-shadow:
      0 var(--lip-h) 0 var(--lip),
      0 calc(var(--lip-h) + 3px) 12px rgba(43, 45, 66, 0.16),
      inset 0 2px 0 rgba(255, 255, 255, 0.5);
    transition: transform 140ms cubic-bezier(0.3, 0.7, 0.4, 1.5), box-shadow 140ms ease, filter 140ms ease;
  }
  .btn::before {
    content: '';
    position: absolute;
    z-index: -1;
    inset: 2px 18% auto;
    height: 34%;
    border-radius: 999px;
    background: linear-gradient(rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0));
    pointer-events: none;
  }

  .sm { --h: 34px; --px: 14px; --fs: 0.875rem; --lip-h: 3px; }
  .lg { --h: 54px; --px: 30px; --fs: 1.1875rem; --lip-h: 5px; }

  .secondary {
    --bg: rgba(255, 255, 255, 0.94);
    --lip: rgba(43, 45, 66, 0.17);
    box-shadow:
      0 var(--lip-h) 0 var(--lip),
      0 calc(var(--lip-h) + 3px) 12px rgba(43, 45, 66, 0.12),
      inset 0 0 0 1.5px rgba(43, 45, 66, 0.08);
  }
  .secondary::before, .ghost::before, .danger::before { display: none; }
  .ghost {
    --bg: transparent;
    box-shadow: none;
  }
  .ghost:hover:not(:disabled) { --bg: rgba(255, 255, 255, 0.6); }
  .danger {
    --bg: #ffe3e7;
    --fg: #b4233c;
    --lip: #f0afba;
  }
  .on {
    --bg: var(--berry);
    --fg: #fff;
    --lip: #3b3fc4;
  }

  .btn:hover:not(:disabled) {
    filter: brightness(1.04) saturate(1.06);
    transform: translateY(-1px);
  }
  .btn:active:not(:disabled) {
    transform: translateY(calc(var(--lip-h) - 1px)) scale(0.96);
    box-shadow: 0 1px 0 var(--lip), 0 2px 6px rgba(43, 45, 66, 0.14), inset 0 2px 0 rgba(255, 255, 255, 0.35);
  }
  .ghost:active:not(:disabled) { box-shadow: none; }
  .still:hover:not(:disabled), .still:active:not(:disabled) { transform: none; }

  .btn:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 3px;
  }
  .btn:disabled {
    --bg: #ece6dc;
    --fg: #8e90a6;
    cursor: not-allowed;
    filter: none;
    box-shadow: inset 0 0 0 1.5px rgba(43, 45, 66, 0.06);
  }
  .btn:disabled::before { display: none; }
  .ghost:disabled { --bg: transparent; box-shadow: none; }
</style>
