<script lang="ts">
  import { ERROR_TH, type Profile, type ProfileRes, type UpdateMeReq } from '@pun-puan/shared';
  import { onMount, untrack } from 'svelte';
  import { ApiFail, api } from '../lib/api';
  import { setLowGraphics, settings } from '../lib/settings.svelte';
  import FlagPicker from '../profile/FlagPicker.svelte';
  import NameField from '../profile/NameField.svelte';
  import { validName } from '../profile/nameRules';
  import Button from '../ui/Button.svelte';

  interface Props { profile: Profile; onProfile: (p: Profile) => void; onBack: () => void }
  let { profile, onProfile, onBack }: Props = $props();

  const uid = $props.id();
  let name = $state(untrack(() => profile.name));
  let flag = $state(untrack(() => profile.flag));
  let saved = $state<{ name: string; flag: string } | null>(null);
  const base = $derived(saved ?? { name: profile.name, flag: profile.flag });

  let saving = $state(false);
  let error = $state<string | null>(null);
  let done = $state(false);

  const clean = $derived(validName(name));
  const changes = $derived.by((): UpdateMeReq => {
    const req: UpdateMeReq = {};
    if (clean !== null && clean !== base.name) req.name = clean;
    if (flag !== base.flag) req.flag = flag;
    return req;
  });
  const canSave = $derived(!saving && clean !== null && Object.keys(changes).length > 0);

  function edited() {
    done = false;
  }

  async function save(e: SubmitEvent) {
    e.preventDefault();
    if (!canSave) return;
    const req = changes;
    saving = true;
    error = null;
    done = false;
    let res: ProfileRes;
    try {
      res = await api.updateMe(req);
    } catch (err) {
      error = err instanceof ApiFail ? err.message : ERROR_TH.internal;
      saving = false;
      return;
    }
    saving = false;
    saved = { name: res.profile.name, flag: res.profile.flag };
    done = true;
    onProfile(res.profile);
  }

  let heading: HTMLHeadingElement | undefined = $state();
  onMount(() => heading?.focus({ preventScroll: true }));
</script>

<section class="settings" class:solid={settings.lowGraphics} data-testid="screen-settings" aria-labelledby="{uid}-title">
  <div class="sheet">
    <header class="head">
      <h1 id="{uid}-title" class="title" tabindex="-1" bind:this={heading}>ตั้งค่า</h1>
      <Button variant="secondary" onclick={onBack}>
        <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5" /></svg>กลับ
      </Button>
    </header>

    <form class="profile" onsubmit={save}>
      <div class="name">
        <NameField value={name} onInput={(v) => { name = v; edited(); }} />
      </div>
      <div class="where">
        <FlagPicker label="ประเทศ" value={flag} onChange={(code) => { flag = code; edited(); }} disabled={saving} />
      </div>
      <div class="save">
        <div class="save-row">
          <Button type="submit" disabled={!canSave}>{saving ? 'กำลังบันทึก…' : 'บันทึก'}</Button>
          <span class="saved" role="status">
            {#if done}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.5 12.5 4 4 9-9" /></svg>บันทึกแล้ว
            {/if}
          </span>
        </div>
        {#if error}<p class="error" role="alert">{error}</p>{/if}
      </div>
    </form>

    <div class="option">
      <div class="option-text">
        <label id="{uid}-low" for="{uid}-low-switch" class="option-label">กราฟิกแบบประหยัด</label>
        <p id="{uid}-low-hint" class="option-hint">ปิดเงาและลดรายละเอียด เหมาะกับเครื่องที่ช้า</p>
      </div>
      <button
        id="{uid}-low-switch"
        type="button"
        role="switch"
        class="switch"
        aria-checked={settings.lowGraphics}
        aria-labelledby="{uid}-low"
        aria-describedby="{uid}-low-hint"
        onclick={() => setLowGraphics(!settings.lowGraphics)}
      >
        <span class="knob" aria-hidden="true"></span>
      </button>
    </div>
  </div>
</section>

<style>
  .settings {
    position: fixed;
    inset: 0;
    z-index: 10;
    display: grid;
    place-items: center;
    padding: 24px;
    box-sizing: border-box;
    overflow-y: auto;
    color: var(--ink);
    font-family: var(--font);
    background: radial-gradient(ellipse at 50% 60%, rgba(43, 45, 66, 0) 40%, rgba(43, 45, 66, 0.22));
  }
  .sheet {
    width: min(860px, 100%);
    box-sizing: border-box;
    padding: 24px 32px 28px;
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
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 14px;
  }
  .title {
    margin: 0;
    font-size: 2.25rem;
    font-weight: 700;
    line-height: 1.3;
    text-shadow: 0 3px 0 rgba(255, 182, 39, 0.55);
  }
  .title:focus { outline: none; }
  .icon {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .profile {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.08fr);
    grid-template-rows: auto 1fr;
    grid-template-areas: 'name where' 'save where';
    gap: 24px 36px;
    padding-bottom: 24px;
    border-bottom: 1.5px solid rgba(43, 45, 66, 0.08);
  }
  .name { grid-area: name; min-width: 0; }
  .where {
    grid-area: where;
    min-width: 0;
    --list-h: 200px;
  }
  .save {
    grid-area: save;
    align-self: end;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .save-row {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .saved {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #0b6b44;
    font-weight: 700;
    line-height: 1.5;
  }
  .saved svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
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

  .option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
    padding-top: 20px;
  }
  .option-label {
    display: block;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.5;
    cursor: pointer;
  }
  .option-hint {
    margin: 2px 0 0;
    color: var(--ink-soft);
    font-size: 0.9375rem;
    line-height: 1.5;
  }
  .switch {
    position: relative;
    flex: none;
    width: 64px;
    height: 36px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: #fff;
    box-shadow: inset 0 0 0 2px #8a8ca0;
    cursor: pointer;
    transition: background-color 160ms ease, box-shadow 160ms ease;
  }
  .knob {
    position: absolute;
    top: 50%;
    left: 18px;
    width: 18px;
    height: 18px;
    margin: -9px 0 0 -9px;
    border-radius: 50%;
    background: #6f7289;
    transition: transform 180ms cubic-bezier(0.3, 0.7, 0.4, 1.3), width 180ms ease, height 180ms ease, margin 180ms ease,
      background-color 180ms ease;
  }
  .switch[aria-checked='true'] {
    background: var(--berry);
    box-shadow: inset 0 0 0 2px #4b4fd8, 0 2px 0 #3b3fc4;
  }
  .switch[aria-checked='true'] .knob {
    width: 26px;
    height: 26px;
    margin: -13px 0 0 -13px;
    background: #fff;
    box-shadow: 0 2px 4px rgba(43, 45, 66, 0.25);
    transform: translateX(28px);
  }
  .switch:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 3px;
  }

  @media (max-width: 760px) {
    .profile {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: none;
      grid-template-areas: 'name' 'where' 'save';
    }
  }
</style>
