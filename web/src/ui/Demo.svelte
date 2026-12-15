<script lang="ts">
  import { LEVELS, type IngredientId } from '@pun-puan/shared';
  import IngredientChip from '../components/IngredientChip.svelte';
  import Hud from '../game/Hud.svelte';
  import LevelSelect from '../screens/LevelSelect.svelte';
  import Pause from '../screens/Pause.svelte';
  import Result from '../screens/Result.svelte';
  import Button from './Button.svelte';
  import CoinBadge from './CoinBadge.svelte';
  import Modal from './Modal.svelte';
  import Panel from './Panel.svelte';
  import ProgressBar from './ProgressBar.svelte';
  import Stars from './Stars.svelte';
  import { ALL_INGREDIENTS, jar, makeProfile, makeRun, makeSim } from './fixtures';

  const q = new URLSearchParams(location.search);
  const view = q.get('view') ?? 'kit';
  const log = (...args: unknown[]) => console.log('[demo]', ...args);

  function hudSim(name: string | null) {
    if (name === 'busy') {
      const level = LEVELS[11];
      return makeSim({
        level,
        ingredients: ALL_INGREDIENTS,
        blendMs: 1100,
        blenders: [jar(['mango', 'mango', 'yogurt', 'honey'], 'blending', 173_000), jar(['banana', 'milk', 'kiwi'], 'ready')],
        activeBlender: 0,
        timeMs: level.durationSec * 1000 - 7_200,
        coins: Math.round(level.targets[1] * 1.08),
      });
    }
    if (name === 'ready') {
      return makeSim({ level: LEVELS[2], blenders: [jar(['strawberry', 'banana', 'ice'], 'ready')], timeMs: 61_000, coins: LEVELS[2].targets[0] + 6 });
    }
    return makeSim({
      level: LEVELS[2],
      blenders: [jar(['banana', 'strawberry', 'milk'])],
      timeMs: 48_000,
      coins: LEVELS[2].targets[0] + 8,
      served: 5,
    });
  }
  const sim = hudSim(q.get('fixture'));
  const toast = q.get('fixture') === 'busy' ? 'ผิดออเดอร์! ลูกค้าเดินออกไป' : '+24 เหรียญ (ทิป 6)';
  const hud = {
    onIngredient: (id: IngredientId) => log('ingredient', id),
    onBlend: () => log('blend'),
    onTrash: () => log('trash'),
    onSelectBlender: (i: number) => log('selectBlender', i),
    onPause: () => log('pause'),
  };

  const cleared = Math.min(15, Math.max(0, Number(q.get('cleared') ?? 4) || 0));
  const bestStars = [3, 2, 3, 1, 2, 3, 1, 2, 3, 2, 1, 3, 2, 2, 3];
  const profile = makeProfile({
    name: 'น้องมะม่วง',
    flag: q.get('flag') ?? 'TH',
    coins: 1250,
    shopPoints: 4500,
    highestCleared: cleared,
    stars: bestStars.map((s, i) => (i < cleared ? s : 0)),
  });

  const outcome = q.get('outcome') ?? 'pass';
  const resultLevel = LEVELS[2];
  const passCoins = resultLevel.targets[1] + 9;
  const failCoins = resultLevel.targets[0] - 18;
  const resultSim = makeSim({
    level: resultLevel,
    status: 'ended',
    timeMs: resultLevel.durationSec * 1000,
    coins: outcome === 'fail' ? failCoins : outcome === 'capped' ? passCoins + 400 : passCoins,
    served: outcome === 'fail' ? 4 : 11,
    tips: outcome === 'fail' ? 6 : 27,
    wrong: 1,
    timedOut: outcome === 'fail' ? 4 : 2,
  });
  const run =
    outcome === 'saving' || outcome === 'error'
      ? null
      : outcome === 'fail'
        ? makeRun({ acceptedCoins: failCoins, stars: 0, passed: false, bestStars: 0 })
        : makeRun({ acceptedCoins: passCoins, stars: 2, passed: true, bestStars: 2, capped: outcome === 'capped', newlyUnlocked: 4 });
  const error = outcome === 'error' ? 'บันทึกผลไม่สำเร็จ — เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' : null;
  const canNext = outcome === 'pass' || outcome === 'capped';

  let modalOpen = $state(false);
  let pressed = $state(0);
</script>

<main class="demo" data-testid="ui-demo">
  <div class="scene" aria-hidden="true">
    <div class="window"></div>
    <div class="door"></div>
    <div class="people">
      {#each ['#7E4BC6', '#3DDC97', '#F8A13F'] as shirt, i (i)}
        <div class="person" style:--shirt={shirt}>
          <div class="bubble"><span></span><span></span><i></i></div>
          <div class="head"></div>
          <div class="body"></div>
        </div>
      {/each}
    </div>
    <div class="counter"><div class="bins">{#each Array(5) as _, i (i)}<span></span>{/each}</div></div>
  </div>

  {#if view === 'hud'}
    <Hud {sim} {toast} {...hud} />
  {:else if view === 'pause'}
    <Hud sim={hudSim(null)} toast={null} {...hud} />
    <Pause onResume={() => log('resume')} onQuit={() => log('quit')} />
  {:else if view === 'levels'}
    <LevelSelect
      {profile}
      playDisabled={q.get('nowebgl') === '1'}
      onPlay={(n) => log('play', n)}
      onNav={(to) => log('nav', to)}
    />
  {:else if view === 'result'}
    <Result
      level={resultLevel}
      sim={resultSim}
      saving={outcome === 'saving'}
      {run}
      {error}
      onRetrySave={() => log('retrySave')}
      onReplay={() => log('replay')}
      onNext={canNext ? () => log('next') : null}
      onLevels={() => log('levels')}
      onShop={() => log('shop')}
    />
  {:else}
    <div class="kit">
      <Panel title="ปุ่ม" class="wide">
        {#each ['primary', 'secondary', 'ghost', 'danger'] as const as variant (variant)}
          <div class="row">
            <Button {variant} size="sm" onclick={() => log(variant, 'sm')}>ปุ่มเล็ก</Button>
            <Button {variant} onclick={() => log(variant, 'md')}>เปิดร้าน!</Button>
            <Button {variant} size="lg" onclick={() => log(variant, 'lg')}>เล่นต่อ</Button>
            <Button {variant} disabled>เหรียญไม่พอ</Button>
          </div>
        {/each}
        <div class="row">
          {#each [0, 1] as i (i)}
            <Button size="sm" variant="secondary" pressed={pressed === i} onclick={() => (pressed = i)}>เครื่อง {i + 1}</Button>
          {/each}
          <Button variant="secondary" ariaLabel="พักเกม" onclick={() => log('pause')}>พัก</Button>
          <Button onclick={() => (modalOpen = true)}>เปิดหน้าต่าง</Button>
        </div>
      </Panel>

      <Panel title="เหรียญและดาว">
        <div class="row">
          <CoinBadge value={0} />
          <CoinBadge value={1250} />
          <CoinBadge value={300} label="ราคา" />
        </div>
        <div class="row">
          {#each [0, 1, 2, 3] as const as n (n)}<Stars count={n} />{/each}
        </div>
        <div class="row center"><Stars count={2} size="lg" /></div>
      </Panel>

      <Panel title="แถบความคืบหน้า">
        <div class="stack">
          <ProgressBar value={0} max={85} marks={[45, 65, 85]} label="ว่าง" />
          <ProgressBar value={58} max={85} marks={[45, 65, 85]} label="บางส่วน" />
          <ProgressBar value={85} max={85} marks={[45, 65, 85]} label="เต็ม" />
          <div style="--bar-h: 10px"><ProgressBar value={900} max={1500} label="กำลังปั่น" /></div>
        </div>
      </Panel>

      <Panel title="ชิปวัตถุดิบ">
        <div class="row wrap">
          {#each ALL_INGREDIENTS as id (id)}<IngredientChip {id} />{/each}
          <IngredientChip id="ice" count={2} size="sm" />
        </div>
      </Panel>
    </div>

    {#if modalOpen}
      <Modal title="ตัวอย่างหน้าต่าง" onClose={() => (modalOpen = false)}>
        <p>กด Esc หรือปุ่มด้านล่างเพื่อปิด</p>
        <Button onclick={() => (modalOpen = false)}>ปิด</Button>
      </Modal>
    {/if}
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
      radial-gradient(ellipse at 50% 30%, rgba(255, 255, 255, 0.6), transparent 60%),
      linear-gradient(#ffeedd 0%, #ffe0c4 55%, #f7c9a4 100%);
  }
  .window {
    position: absolute;
    top: 9%;
    left: 8%;
    width: 22%;
    height: 32%;
    border-radius: 18px;
    background: linear-gradient(160deg, #bfe8ff, #8fd3f5 60%, #d8f3ff);
    box-shadow: inset 0 0 0 10px #fff6ea, 0 6px 0 rgba(43, 45, 66, 0.08);
  }
  .door {
    position: absolute;
    top: 6%;
    right: 9%;
    width: 13%;
    height: 50%;
    border-radius: 60px 60px 0 0;
    background: linear-gradient(#d9a273, #c98d5e);
    box-shadow: inset 0 0 0 9px #f3d2b2;
  }
  .people {
    position: absolute;
    top: 21%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 110px;
  }
  .person {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .bubble {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 14px;
    padding: 8px 10px;
    border-radius: 16px;
    background: #fff;
    box-shadow: 0 6px 14px rgba(43, 45, 66, 0.15);
  }
  .bubble span {
    width: 46px;
    height: 16px;
    border-radius: 999px;
    background: #f1ece4;
  }
  .bubble i {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: conic-gradient(var(--mint) 0 70%, rgba(43, 45, 66, 0.1) 0);
  }
  .head {
    width: 62px;
    height: 62px;
    border-radius: 50%;
    background: #f2c7a5;
  }
  .body {
    width: 98px;
    height: 110px;
    margin-top: -6px;
    border-radius: 48px 48px 0 0;
    background: var(--shirt);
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
  .bins {
    position: absolute;
    top: 22%;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    gap: 22px;
  }
  .bins span {
    width: 86px;
    height: 56px;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.55);
    box-shadow: inset 0 -8px 0 rgba(43, 45, 66, 0.08);
  }

  .kit {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    padding: 24px;
    box-sizing: border-box;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    align-content: start;
    gap: 20px;
  }
  .kit :global(.wide) { grid-column: 1 / -1; }
  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin: 10px 0;
  }
  .row.wrap { flex-wrap: wrap; gap: 6px; }
  .row.center { justify-content: center; padding-top: 14px; }
  .stack {
    display: flex;
    flex-direction: column;
    gap: 18px;
    padding: 8px 4px;
  }
</style>
