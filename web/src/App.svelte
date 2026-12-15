<script lang="ts">
  import {
    MAX_LEVEL, STARTER_ITEMS, levelById, ownedIngredients,
    type LevelDef, type NewPlayerRes, type Profile,
  } from '@pun-puan/shared';
  import { onDestroy } from 'svelte';
  import Hud from './game/Hud.svelte';
  import { ApiFail, api, onUnauthorized } from './lib/api';
  import { installDebug, seedFrom } from './lib/debug';
  import { measureFps, tooSlow } from './lib/fpsWatch';
  import { clearIdentity, getIdentity, setIdentity } from './lib/identity';
  import { keyToCommand, normalizeKey } from './lib/keyboard';
  import { lookOf } from './lib/look';
  import { createSession, type Session } from './lib/session.svelte';
  import { motion, setLowGraphics, settings } from './lib/settings.svelte';
  import Stage from './scene/Stage.svelte';
  import type { RenderInfo, SceneLook } from './scene/types';
  import Leaderboard from './screens/Leaderboard.svelte';
  import LevelSelect from './screens/LevelSelect.svelte';
  import Pause from './screens/Pause.svelte';
  import Result from './screens/Result.svelte';
  import Settings from './screens/Settings.svelte';
  import Shop from './screens/Shop.svelte';
  import Welcome from './screens/Welcome.svelte';
  import Button from './ui/Button.svelte';
  import Panel from './ui/Panel.svelte';

  type View =
    | { name: 'boot' }
    | { name: 'offline'; message: string }
    | { name: 'welcome'; notice: string | null }
    | { name: 'levels' }
    | { name: 'game'; level: LevelDef }
    | { name: 'shop' }
    | { name: 'leaderboard' }
    | { name: 'settings' };

  let view = $state.raw<View>({ name: 'boot' });
  let profile = $state.raw<Profile | null>(null);
  let session = $state.raw<Session | null>(null);
  let preview = $state.raw<SceneLook | null>(null);
  let noWebGL = $state(false);
  let renderInfo: RenderInfo | null = null;
  let slowHint = $state(false);
  let slowHintUsed = false;
  let stopFpsWatch: (() => void) | null = null;

  const look = $derived(lookOf(profile, preview));
  const ingredients = $derived(ownedIngredients(profile?.owned ?? STARTER_ITEMS));
  const interactive = $derived(view.name === 'game' && session !== null && session.phase === 'playing' && !session.paused);
  const nextLevel = $derived(
    view.name === 'game' && session?.run?.passed === true && view.level.id < MAX_LEVEL ? view.level.id + 1 : null,
  );

  async function boot() {
    if (!getIdentity()) {
      view = { name: 'welcome', notice: null };
      return;
    }
    view = { name: 'boot' };
    try {
      profile = (await api.me()).profile;
      view = { name: 'levels' };
    } catch (err) {
      if (err instanceof ApiFail && err.status === 401) forgetPlayer();
      else view = { name: 'offline', message: err instanceof ApiFail ? err.message : 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' };
    }
  }

  function forgetPlayer() {
    session?.stop();
    session = null;
    slowHint = false;
    clearIdentity();
    profile = null;
    preview = null;
    view = { name: 'welcome', notice: 'ไม่พบข้อมูลผู้เล่นเดิม เริ่มใหม่ได้เลย' };
  }

  function welcomed(res: NewPlayerRes) {
    setIdentity({ playerId: res.playerId, token: res.token });
    profile = res.profile;
    view = { name: 'levels' };
  }

  function play(levelId: number) {
    const level = levelById(levelId);
    if (!level || !profile) return;
    session?.stop();
    const next = createSession(level, profile, {
      now: () => performance.now(),
      raf: (cb) => requestAnimationFrame(cb),
      cancelRaf: (id) => cancelAnimationFrame(id),
      submit: async (req) => {
        const res = await api.submitRun(req);
        profile = res.profile;
        return res;
      },
      seed: seedFrom(location.search, Date.now()),
      doc: document,
    });
    session = next;
    view = { name: 'game', level };
    slowHint = false;
    next.start();
    watchFps(next);
  }

  function watchFps(s: Session) {
    stopFpsWatch?.();
    stopFpsWatch = null;
    if (slowHintUsed || settings.lowGraphics) return;
    stopFpsWatch = measureFps(
      { raf: (cb) => requestAnimationFrame(cb), cancelRaf: (id) => cancelAnimationFrame(id), now: () => performance.now() },
      (fps) => {
        stopFpsWatch = null;
        if (slowHintUsed || !tooSlow(fps)) return;
        slowHintUsed = true;
        slowHint = true;
      },
      { keep: () => session === s && s.phase === 'playing' && !s.paused && !settings.lowGraphics },
    );
  }

  function useLowGraphics() {
    setLowGraphics(true);
    slowHint = false;
  }

  function leaveGame(to: View) {
    session?.stop();
    session = null;
    slowHint = false;
    view = to;
  }

  function backToLevels() {
    preview = null;
    view = { name: 'levels' };
  }

  function onKeydown(e: KeyboardEvent) {
    const s = session;
    if (!s || view.name !== 'game' || s.phase !== 'playing' || s.paused) return;
    if (e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
    const targetTag = e.target instanceof Element ? e.target.tagName : undefined;
    const cmd = keyToCommand({ key: normalizeKey(e.key, e.code), targetTag }, s.sim.config.ingredients);
    if (!cmd) return;
    e.preventDefault();
    if (e.repeat) return;
    switch (cmd.type) {
      case 'ingredient': s.addIngredient(cmd.id); break;
      case 'serveSeat': s.serveSeat(cmd.seat); break;
      case 'blend': s.blend(); break;
      case 'trash': s.trash(); break;
      case 'switchBlender': s.switchBlender(); break;
      case 'pause': s.pause(); break;
    }
  }

  installDebug(location.search, {
    state: () => session?.sim ?? null,
    renderInfo: () => renderInfo,
    setTimeScale: (n) => session?.setTimeScale(n),
  });

  onUnauthorized(forgetPlayer);
  boot();
  onDestroy(() => {
    onUnauthorized(null);
    stopFpsWatch?.();
    session?.stop();
  });
</script>

<svelte:window onkeydown={onKeydown} />

<div class="app">
  <Stage
    {look}
    sim={session?.sim ?? null}
    {ingredients}
    quality={settings.lowGraphics ? 'low' : 'high'}
    reducedMotion={motion.reduced}
    {interactive}
    shopDocked={view.name === 'shop'}
    onIngredient={(id) => session?.addIngredient(id)}
    onBlender={(i) => session?.tapBlender(i)}
    onServe={(id) => session?.serve(id)}
    onRenderInfo={(info) => (renderInfo = info)}
    onNoWebGL={() => (noWebGL = true)}
  />

  {#if view.name === 'offline'}
    <div class="offline">
      <Panel title={view.message}>
        <div class="retry"><Button size="lg" onclick={boot}>ลองใหม่</Button></div>
      </Panel>
    </div>
  {:else if view.name === 'welcome'}
    <Welcome notice={view.notice} onDone={welcomed} />
  {:else if view.name === 'levels' && profile}
    <LevelSelect {profile} playDisabled={noWebGL} onPlay={play} onNav={(to) => (view = { name: to })} />
  {:else if view.name === 'game' && session}
    {#if session.phase === 'playing'}
      <Hud
        sim={session.sim}
        toast={session.toast}
        onIngredient={(id) => session?.addIngredient(id)}
        onBlend={() => session?.blend()}
        onTrash={() => session?.trash()}
        onSelectBlender={(i) => session?.selectBlender(i)}
        onPause={() => session?.pause()}
      />
      {#if slowHint}
        <div class="slow-hint" role="status">
          <p>เครื่องนี้แสดงภาพช้า ลองใช้<span class="keep">กราฟิกแบบประหยัด</span>ไหม?</p>
          <div class="slow-actions">
            <Button size="sm" onclick={useLowGraphics}>เปิดกราฟิกแบบประหยัด</Button>
            <Button variant="secondary" size="sm" onclick={() => (slowHint = false)}>ไม่เป็นไร</Button>
          </div>
        </div>
      {/if}
      {#if session.paused}
        <Pause onResume={() => session?.resume()} onQuit={() => leaveGame({ name: 'levels' })} />
      {/if}
    {:else}
      <Result
        level={view.level}
        sim={session.sim}
        saving={session.phase === 'saving'}
        run={session.run}
        error={session.error}
        onRetrySave={() => session?.retrySave()}
        onReplay={() => view.name === 'game' && play(view.level.id)}
        onNext={nextLevel === null ? null : () => nextLevel !== null && play(nextLevel)}
        onLevels={() => leaveGame({ name: 'levels' })}
        onShop={() => leaveGame({ name: 'shop' })}
      />
    {/if}
  {:else if view.name === 'shop' && profile}
    <Shop {profile} onProfile={(p) => (profile = p)} onPreview={(l) => (preview = l)} onBack={backToLevels} />
  {:else if view.name === 'leaderboard'}
    <Leaderboard onBack={backToLevels} />
  {:else if view.name === 'settings' && profile}
    <Settings {profile} onProfile={(p) => (profile = p)} onBack={backToLevels} />
  {/if}
</div>

<style>
  .app {
    position: fixed;
    inset: 0;
    overflow: hidden;
  }
  .offline {
    position: fixed;
    inset: 0;
    z-index: 30;
    display: grid;
    place-items: center;
    padding: 24px;
    background: radial-gradient(ellipse at 50% 45%, rgba(43, 45, 66, 0.12), rgba(43, 45, 66, 0.4));
  }
  .offline :global(.panel) {
    width: min(420px, 100%);
    padding: 28px;
    text-align: center;
  }
  .retry {
    display: flex;
    justify-content: center;
    margin-top: 8px;
  }
  .slow-hint {
    position: fixed;
    top: 96px;
    left: 16px;
    z-index: 11;
    width: min(280px, calc(100vw - 32px));
    box-sizing: border-box;
    padding: 12px 14px;
    border-radius: 20px;
    background: rgba(255, 252, 246, 0.97);
    box-shadow: 0 8px 22px rgba(43, 45, 66, 0.18), inset 0 0 0 1px rgba(255, 255, 255, 0.6);
    color: var(--ink);
    font-family: var(--font);
  }
  .slow-hint p {
    margin: 0 0 10px;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.45;
  }
  .slow-hint .keep { white-space: nowrap; }
  .slow-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
</style>
