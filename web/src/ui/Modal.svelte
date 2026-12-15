<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import Panel from './Panel.svelte';

  interface Props { title: string; children: Snippet; onClose?: () => void }
  let { title, children, onClose }: Props = $props();

  const uid = $props.id();
  const titleId = `${uid}-title`;
  let dialog: HTMLDivElement | undefined = $state();

  const FOCUSABLE =
    'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const focusables = (): HTMLElement[] => (dialog ? [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)] : []);

  onMount(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (focusables()[0] ?? dialog)?.focus({ preventScroll: true });
    return () => {
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  });

  function onDialogKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && onClose) {
      e.preventDefault();
      e.stopPropagation();
      if (!e.repeat) onClose();
      return;
    }
    if (e.key !== 'Tab') return;
    const els = focusables();
    if (els.length === 0) {
      e.preventDefault();
      return;
    }
    const first = els[0];
    const last = els[els.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  function onWindowKeydown(e: KeyboardEvent) {
    if (e.key !== 'Escape' || e.defaultPrevented || !onClose) return;
    if (dialog && e.target instanceof Node && dialog.contains(e.target)) return;
    e.preventDefault();
    if (!e.repeat) onClose();
  }

  function keepFocus(e: MouseEvent) {
    if (e.target === e.currentTarget) e.preventDefault();
  }
</script>

<svelte:window onkeydown={onWindowKeydown} />

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="backdrop" onmousedown={keepFocus}>
  <div
    bind:this={dialog}
    class="dialog"
    role="dialog"
    aria-modal="true"
    aria-labelledby={titleId}
    tabindex="-1"
    onkeydown={onDialogKeydown}
  >
    <Panel class="modal-panel">
      <h2 id={titleId} class="title">{title}</h2>
      {@render children()}
    </Panel>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: grid;
    place-items: center;
    padding: 24px;
    background: radial-gradient(ellipse at 50% 45%, rgba(43, 45, 66, 0.28), rgba(43, 45, 66, 0.55));
    animation: fade 180ms ease-out both;
  }
  .dialog {
    width: min(440px, 100%);
    outline: none;
    animation: rise 260ms cubic-bezier(0.2, 0.9, 0.3, 1.25) both;
  }
  .dialog :global(.modal-panel) {
    padding: 28px 28px 26px;
    border-radius: 28px;
    text-align: center;
    background: rgba(255, 252, 246, 0.95);
    -webkit-backdrop-filter: blur(24px) saturate(1.2);
    backdrop-filter: blur(24px) saturate(1.2);
  }
  .dialog :global(.modal-panel.solid) {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .title {
    margin: 0 0 8px;
    font-size: 1.75rem;
    font-weight: 700;
    line-height: 1.3;
  }
  @keyframes fade {
    from { opacity: 0; }
  }
  @keyframes rise {
    from { opacity: 0; transform: translateY(14px) scale(0.94); }
  }
</style>
