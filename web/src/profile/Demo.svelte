<script lang="ts">
  import type { NewPlayerRes, Profile } from '@pun-puan/shared';
  import { ApiFail, api } from '../lib/api';
  import { getIdentity, setIdentity } from '../lib/identity';
  import Leaderboard from '../screens/Leaderboard.svelte';
  import Settings from '../screens/Settings.svelte';
  import Welcome from '../screens/Welcome.svelte';
  import Button from '../ui/Button.svelte';
  import Panel from '../ui/Panel.svelte';

  type View = 'welcome' | 'leaderboard' | 'settings';
  const q = new URLSearchParams(location.search);
  const asView = (v: string | null): View => (v === 'leaderboard' || v === 'settings' ? v : 'welcome');
  const log = (...args: unknown[]) => console.log('[demo]', ...args);
  const notice = q.get('notice') === '1' ? 'ไม่พบข้อมูลผู้เล่นเดิม เริ่มใหม่ได้เลย' : null;

  let view = $state<View>(asView(q.get('view')));
  let profile = $state<Profile | null>(null);
  let problem = $state<string | null>(null);

  function go(to: View) {
    view = to;
    const url = new URL(location.href);
    url.searchParams.set('view', to);
    history.replaceState(null, '', url);
  }

  function onDone(res: NewPlayerRes) {
    setIdentity({ playerId: res.playerId, token: res.token });
    profile = res.profile;
    log('created', res.playerId, res.profile.name, res.profile.flag);
    go('leaderboard');
  }

  async function loadProfile() {
    problem = null;
    if (!getIdentity()) {
      problem = 'ยังไม่มีผู้เล่นในเบราว์เซอร์นี้ — สร้างที่ view=welcome ก่อน';
      return;
    }
    try {
      profile = (await api.me()).profile;
    } catch (err) {
      problem = err instanceof ApiFail ? err.message : String(err);
    }
  }

  $effect(() => {
    if (view === 'settings' && profile === null) loadProfile();
  });
</script>

<main class="demo" data-testid="profile-demo">
  <div class="scene" aria-hidden="true">
    <div class="window"></div>
    <div class="door"></div>
    <div class="counter"><div class="blender"></div></div>
  </div>

  {#if view === 'welcome'}
    <Welcome {notice} {onDone} />
  {:else if view === 'leaderboard'}
    <Leaderboard onBack={() => log('back')} />
  {:else if profile}
    <Settings
      {profile}
      onProfile={(p) => {
        profile = p;
        log('profile', p.name, p.flag);
      }}
      onBack={() => log('back')}
    />
  {:else if problem}
    <div class="note">
      <Panel title="หน้าสาธิตโปรไฟล์">
        <p>{problem}</p>
        <div class="row">
          <Button variant="secondary" onclick={loadProfile}>ลองใหม่</Button>
          <Button onclick={() => go('welcome')}>ไปหน้าตั้งชื่อ</Button>
        </div>
      </Panel>
    </div>
  {/if}
</main>

<style>
  .demo {
    position: fixed;
    inset: 0;
    overflow: hidden;
    font-family: var(--font);
    color: var(--ink);
  }

  .scene {
    position: absolute;
    inset: 0;
    background:
      radial-gradient(ellipse at 50% 28%, rgba(255, 255, 255, 0.65), transparent 60%),
      linear-gradient(#ffeedd 0%, #ffe0c4 55%, #f7c9a4 100%);
  }
  .window {
    position: absolute;
    top: 10%;
    left: 7%;
    width: 21%;
    height: 30%;
    border-radius: 18px;
    background: linear-gradient(160deg, #bfe8ff, #8fd3f5 60%, #d8f3ff);
    box-shadow: inset 0 0 0 10px #fff6ea, 0 6px 0 rgba(43, 45, 66, 0.08);
  }
  .door {
    position: absolute;
    top: 6%;
    right: 8%;
    width: 13%;
    height: 50%;
    border-radius: 60px 60px 0 0;
    background: linear-gradient(#d9a273, #c98d5e);
    box-shadow: inset 0 0 0 9px #f3d2b2;
  }
  .counter {
    position: absolute;
    left: -5%;
    right: -5%;
    top: 58%;
    bottom: 0;
    background: linear-gradient(#a4ecd0 0 7%, #6fd2ae 7% 9%, #5cc79e 9%);
    box-shadow: 0 -6px 18px rgba(43, 45, 66, 0.12);
  }
  .blender {
    position: absolute;
    top: -110px;
    left: 54%;
    width: 70px;
    height: 120px;
    border-radius: 14px 14px 22px 22px;
    background: linear-gradient(rgba(255, 255, 255, 0.75), rgba(255, 182, 39, 0.75) 55%, #ff8a4d);
    box-shadow: 0 10px 0 #2b2d42;
  }

  .note {
    position: fixed;
    inset: 0;
    display: grid;
    place-items: center;
    padding: 24px;
  }
  .note p { margin: 0 0 16px; line-height: 1.5; }
  .row { display: flex; gap: 12px; }
</style>
