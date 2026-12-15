<script lang="ts">
  import { ERROR_TH } from '@pun-puan/shared';
  import { onMount } from 'svelte';
  import { MAX_NAME, nameLength, validName } from './nameRules';

  interface Props {
    value: string;
    onInput: (value: string) => void;
    label?: string;
    focusOnMount?: boolean;
  }
  let { value, onInput, label = 'ชื่อผู้เล่น', focusOnMount = false }: Props = $props();

  const uid = $props.id();
  const count = $derived(nameLength(value));
  const invalid = $derived(value.trim() !== '' && validName(value) === null);

  let input: HTMLInputElement | undefined = $state();
  onMount(() => {
    if (focusOnMount) input?.focus({ preventScroll: true });
  });
</script>

<div class="field">
  <label class="label" for="{uid}-input">{label}</label>
  <input
    bind:this={input}
    id="{uid}-input"
    type="text"
    placeholder="เช่น น้องมะม่วง"
    autocomplete="off"
    spellcheck="false"
    maxlength="64"
    aria-describedby="{uid}-hint"
    aria-invalid={invalid}
    {value}
    oninput={(e) => onInput(e.currentTarget.value)}
  />
  <div class="meta">
    <span id="{uid}-hint" class="hint" class:bad={invalid} aria-live="polite">
      {invalid ? ERROR_TH.bad_name : 'ไม่เกิน 16 ตัวอักษร'}
    </span>
    <span class="count" class:bad={count > MAX_NAME} aria-hidden="true">{count}/{MAX_NAME}</span>
  </div>
</div>

<style>
  .field {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .label {
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.5;
    min-height: 32px;
    display: flex;
    align-items: center;
  }
  input {
    width: 100%;
    box-sizing: border-box;
    height: 52px;
    padding: 0 16px;
    border: 0;
    border-radius: 16px;
    background: #fff;
    box-shadow: inset 0 0 0 2px rgba(43, 45, 66, 0.12), 0 2px 0 rgba(43, 45, 66, 0.05);
    color: var(--ink);
    font: 600 1.1875rem / 1.4 var(--font);
  }
  input::placeholder {
    color: #6f7289;
    font-weight: 500;
    opacity: 1;
  }
  input:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 2px;
  }
  input[aria-invalid='true'] { box-shadow: inset 0 0 0 2px #e8385a, 0 2px 0 rgba(43, 45, 66, 0.05); }
  .meta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 0 4px;
    font-size: 0.875rem;
    line-height: 1.5;
    color: var(--ink-soft);
  }
  .count {
    flex: none;
    font-variant-numeric: tabular-nums;
  }
  .bad {
    color: #b4233c;
    font-weight: 600;
  }
</style>
