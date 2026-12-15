<script lang="ts">
  import { STARTER_ITEMS, ownedIngredients, type Profile } from '@pun-puan/shared';
  import { onMount } from 'svelte';
  import { ApiFail, api } from '../lib/api';
  import { motion, settings } from '../lib/settings.svelte';
  import Stage from '../scene/Stage.svelte';
  import type { SceneLook } from '../scene/types';
  import Shop from '../screens/Shop.svelte';
  import { profileLook } from './shopView';

  let profile = $state.raw<Profile | null>(null);
  let preview = $state.raw<SceneLook | null>(null);
  let error = $state<string | null>(null);
  let open = $state(true);

  const look = $derived<SceneLook>(preview ?? (profile ? profileLook(profile) : { skin: 'cafe', decor: [], secondBlender: false }));
  const ingredients = $derived(ownedIngredients(profile?.owned ?? STARTER_ITEMS));

  const log = (msg: string) => console.log(`[demo] ${msg}`);
  (window as unknown as { __ppShop: object }).__ppShop = { look: () => look, profile: () => profile };

  onMount(async () => {
    try {
      profile = (await api.me()).profile;
      log(`profile ${profile.name} coins=${profile.coins} points=${profile.shopPoints}`);
    } catch (e) {
      error = e instanceof ApiFail ? e.message : String(e);
      log(`me failed: ${error}`);
    }
  });

  $effect(() => log(`look ${JSON.stringify(look)}`));
</script>

<div class="demo" data-testid="shop-demo">
  <Stage
    {look}
    sim={null}
    {ingredients}
    quality={settings.lowGraphics ? 'low' : 'high'}
    reducedMotion={motion.reduced}
    interactive={false}
    shopDocked={profile !== null && open}
    onNoWebGL={() => log('no webgl')}
  />
  {#if profile && open}
    <Shop
      {profile}
      onProfile={(p: Profile) => {
        profile = p;
        log(`profile coins=${p.coins} points=${p.shopPoints} decor=${p.equippedDecor.join(',')} skin=${p.equippedSkin}`);
      }}
      onPreview={(l: SceneLook | null) => {
        preview = l;
        log(`preview ${l === null ? 'off' : l.skin + ' ' + l.decor.join(',')}`);
      }}
      onBack={() => {
        log('back');
        open = false;
      }}
    />
  {:else if profile}
    <button type="button" class="reopen" onclick={() => (open = true)}>เปิดร้านค้า</button>
  {:else}
    <p class="note" role="status">
      {#if error}
        {error}<br /><small>หน้าสาธิตนี้ต้องมีผู้เล่นใน localStorage (pun-puan.identity.v1) และ server ที่ทำงานอยู่</small>
      {:else}
        กำลังโหลด…
      {/if}
    </p>
  {/if}
</div>

<style>
  .demo {
    position: fixed;
    inset: 0;
  }
  .note, .reopen {
    position: absolute;
    right: 24px;
    bottom: 24px;
    z-index: 10;
    margin: 0;
    padding: 12px 18px;
    border: 0;
    border-radius: 18px;
    background: var(--panel);
    -webkit-backdrop-filter: var(--blur);
    backdrop-filter: var(--blur);
    box-shadow: var(--shadow);
    color: var(--ink);
    font: 600 1rem / 1.5 var(--font);
  }
  .reopen {
    border-radius: 999px;
    cursor: pointer;
  }
  .reopen:focus-visible {
    outline: 3px solid var(--berry);
    outline-offset: 3px;
  }
  small {
    font-weight: 400;
    color: var(--ink-soft);
  }
</style>
