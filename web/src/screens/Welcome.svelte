<script lang="ts">
  import { DEFAULT_COUNTRY, ERROR_TH, type NewPlayerRes } from '@pun-puan/shared';
  import { ApiFail, api } from '../lib/api';
  import { motion, settings } from '../lib/settings.svelte';
  import FlagPicker from '../profile/FlagPicker.svelte';
  import NameField from '../profile/NameField.svelte';
  import { validName } from '../profile/nameRules';
  import Button from '../ui/Button.svelte';

  interface Props { notice?: string | null; onDone: (res: NewPlayerRes) => void }
  let { notice = null, onDone }: Props = $props();

  const uid = $props.id();
  let name = $state('');
  let flag = $state(DEFAULT_COUNTRY);
  let busy = $state(false);
  let error = $state<string | null>(null);
  const clean = $derived(validName(name));

  async function open(e: SubmitEvent) {
    e.preventDefault();
    if (busy || clean === null) return;
    busy = true;
    error = null;
    let res: NewPlayerRes;
    try {
      res = await api.createPlayer({ name: clean, flag });
    } catch (err) {
      error = err instanceof ApiFail ? err.message : ERROR_TH.internal;
      busy = false;
      return;
    }
    onDone(res);
  }
</script>

<section class="welcome" class:solid={settings.lowGraphics} class:enter={!motion.reduced} data-testid="screen-welcome" aria-labelledby="{uid}-title">
  <header class="brand">
    <h1 id="{uid}-title" class="title">ปั่นป่วน!</h1>
    <p class="tagline">ร้านน้ำปั่นที่วุ่นที่สุดในซอย</p>
  </header>

  <form class="sheet" onsubmit={open}>
    {#if notice}
      <p class="notice" role="status" data-testid="welcome-notice">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.6v.1" /></svg>
        {notice}
      </p>
    {/if}

    <div class="cols">
      <div class="name">
        <NameField value={name} onInput={(v) => (name = v)} focusOnMount />
      </div>
      <div class="where">
        <FlagPicker label="ประเทศของคุณ" value={flag} onChange={(code) => (flag = code)} disabled={busy} />
      </div>
      <div class="go">
        <Button type="submit" size="lg" disabled={busy || clean === null}>
          {busy ? 'กำลังเปิดร้าน…' : 'เปิดร้าน!'}
        </Button>
        {#if error}<p class="error" role="alert">{error}</p>{/if}
      </div>
    </div>
  </form>
</section>

<style>
  .welcome {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 22px;
    padding: 24px;
    box-sizing: border-box;
    overflow-y: auto;
    color: var(--ink);
    font-family: var(--font);
    background: radial-gradient(ellipse at 50% 60%, rgba(43, 45, 66, 0) 40%, rgba(43, 45, 66, 0.22));
  }
  .brand { margin-top: auto; }
  .sheet { margin-bottom: auto; }

  .brand {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .title {
    margin: 0;
    font-size: 4.75rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: 0.01em;
    color: #e8385a;
    transform: rotate(-3deg);
    text-shadow:
      0 -4px 0 #fff, 4px 0 0 #fff, -4px 0 0 #fff, 0 4px 0 #fff,
      3px 3px 0 #fff, -3px 3px 0 #fff, 3px -3px 0 #fff, -3px -3px 0 #fff,
      4px 2px 0 #fff, -4px 2px 0 #fff, 4px -2px 0 #fff, -4px -2px 0 #fff,
      0 11px 0 var(--mango), 4px 10px 0 var(--mango), -4px 10px 0 var(--mango),
      0 16px 26px rgba(217, 70, 94, 0.35);
  }
  .tagline {
    margin: 6px 0 0;
    padding: 5px 18px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.94);
    box-shadow: 0 3px 0 rgba(43, 45, 66, 0.1), 0 8px 18px rgba(43, 45, 66, 0.1);
    font-size: 1.125rem;
    font-weight: 600;
    line-height: 1.5;
  }

  .sheet {
    width: min(860px, 100%);
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 28px 32px 30px;
    border-radius: 32px;
    background: rgba(255, 252, 246, 0.93);
    -webkit-backdrop-filter: blur(24px) saturate(1.2);
    backdrop-filter: blur(24px) saturate(1.2);
    box-shadow: var(--shadow), inset 0 1px 0 rgba(255, 255, 255, 0.85), inset 0 0 0 1px rgba(255, 255, 255, 0.5);
  }
  .solid .sheet {
    background: rgba(255, 252, 246, 0.97);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
  .notice {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 10px 16px;
    border-radius: 14px;
    background: rgba(91, 95, 239, 0.12);
    color: #3b3fc4;
    font-weight: 600;
    line-height: 1.5;
  }
  .notice svg {
    flex: none;
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
  }
  .cols {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr);
    grid-template-rows: auto 1fr;
    grid-template-areas: 'name where' 'go where';
    gap: 24px 36px;
  }
  .name { grid-area: name; min-width: 0; }
  .where {
    grid-area: where;
    min-width: 0;
    --list-h: 216px;
  }
  .go {
    grid-area: go;
    align-self: end;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .go :global(.btn) { width: 100%; }
  .error {
    margin: 0;
    padding: 8px 14px;
    border-radius: 14px;
    background: #ffe3e7;
    color: #9e1f36;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.5;
  }

  .enter .title { animation: whirl 720ms cubic-bezier(0.2, 0.9, 0.3, 1.25) both; }
  .enter .tagline { animation: rise 420ms 260ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both; }
  .enter .sheet { animation: rise 460ms 320ms cubic-bezier(0.2, 0.9, 0.3, 1.2) both; }
  @keyframes whirl {
    from { opacity: 0; transform: rotate(-24deg) scale(0.45); }
    55% { opacity: 1; transform: rotate(5deg) scale(1.07); }
    to { transform: rotate(-3deg) scale(1); }
  }
  @keyframes rise {
    from { opacity: 0; transform: translateY(16px) scale(0.97); }
  }

  @media (max-width: 760px) {
    .cols {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: none;
      grid-template-areas: 'name' 'where' 'go';
    }
    .title { font-size: 3.5rem; }
  }
</style>
