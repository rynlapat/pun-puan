<script lang="ts">
  import { T, useTask, useThrelte } from '@threlte/core';
  import type { DecorId, SkinId } from '@pun-puan/shared';
  import { onDestroy } from 'svelte';
  import { SphereGeometry, type Group } from 'three';
  import { useScene } from './context';
  import {
    DECOR_SPOTS, aquariumBaseGeometry, balloonGeometry, catPawGeometry, fishGeometry, fruitShelfGeometry,
    luckyCatGeometry, menuBoardGeometry, neonCupGeometry, pendantGeometry, plantGeometry, plateGeometry, tankGeometry, waterGeometry,
  } from './decor';
  import { useKit } from './kit';
  import { SKIN_STYLES } from './skins';

  interface Props { decor: readonly DecorId[]; skin: SkinId; reducedMotion: boolean }
  let { decor, skin, reducedMotion }: Props = $props();

  const kit = useKit();
  const scene = useScene();
  const { invalidate } = useThrelte();
  const on = $derived(new Set(decor));
  const animate = $derived(kit.high && !reducedMotion);
  const S = DECOR_SPOTS;

  const flat = kit.mat({ vc: true, rough: 0.62, flat: true });
  const glossy = kit.mat({ vc: true, rough: 0.22 });
  const matte = kit.mat({ vc: true, rough: 0.92 });
  const smooth = kit.mat({ vc: true, rough: 0.45 });
  const pink = kit.unlit({ color: '#ff3cac' });
  const cyan = kit.unlit({ color: '#2de2e6' });
  const pinkHalo = kit.unlit({ color: '#ff3cac', opacity: 0.18, additive: true });
  const cyanHalo = kit.unlit({ color: '#2de2e6', opacity: 0.18, additive: true });
  const plate = kit.mat({ color: '#241d36', rough: 0.3 });
  const bulb = kit.unlit({ color: '#fff3c9' });
  const bulbGeo = kit.geo('decor.bulb', () => new SphereGeometry(0.085, 10, 8));
  const water = kit.ownLit({ color: '#4fc3e8', rough: 0.1, opacity: 0.32 });
  const glassBox = kit.ownLit({ color: '#e8fbff', rough: 0.05, opacity: 0.18 });
  water.depthWrite = false;
  glassBox.depthWrite = false;
  const shadeColor = $derived(SKIN_STYLES[skin].accent);
  const FISH = ['#ff8c42', '#ffd23f', '#5b8def'];

  let plant = $state.raw<Group>();
  let balloons = $state.raw<Group>();
  let paw = $state.raw<Group>();
  const lamps: (Group | undefined)[] = [];
  const fish: (Group | undefined)[] = [];
  let resting = true;

  function rest() {
    plant?.rotation.set(0, 0, 0);
    balloons?.rotation.set(0, 0, 0);
    paw?.rotation.set(0, 0, 0);
    lamps.forEach((l) => l?.rotation.set(0, 0, 0));
    fish.forEach((f, i) => f?.position.set(-0.35 + i * 0.32, 1.12 + i * 0.12, -0.08 + i * 0.08));
  }

  useTask(() => {
    if (on.size === 0) return;
    if (!animate) {
      if (!resting) {
        rest();
        resting = true;
        invalidate();
      }
      return;
    }
    resting = false;
    const t = scene.clock.t;
    if (plant) plant.rotation.z = Math.sin(t * 0.9) * 0.025;
    if (balloons) {
      balloons.rotation.z = Math.sin(t * 0.8) * 0.05;
      balloons.rotation.x = Math.sin(t * 0.55 + 1) * 0.04;
    }
    if (paw) paw.rotation.x = -0.25 - Math.abs(Math.sin(t * 3.2)) * 0.55;
    lamps.forEach((l, i) => {
      if (l) l.rotation.z = Math.sin(t * 0.7 + i * 1.3) * 0.012;
    });
    fish.forEach((f, i) => {
      if (!f) return;
      const speed = 0.45 + i * 0.13;
      const ph = t * speed + i * 2.1;
      f.position.set(Math.sin(ph) * 0.48, 1.12 + i * 0.12 + Math.sin(t * 1.7 + i) * 0.03, Math.sin(ph * 0.7 + i) * 0.12);
      f.rotation.y = Math.cos(ph) >= 0 ? 0 : Math.PI;
    });
    invalidate();
  }, { autoInvalidate: false });

  onDestroy(() => {
    kit.release(water);
    kit.release(glassBox);
  });
</script>

{#if on.has('plant')}
  <T.Group bind:ref={plant} position={S.plant.at}>
    <T.Mesh geometry={kit.geo(`decor.plant:${kit.high}`, () => plantGeometry(kit.high))} material={flat} castShadow receiveShadow />
  </T.Group>
{/if}

{#if on.has('balloons')}
  <T.Group bind:ref={balloons} position={S.balloons.at}>
    <T.Mesh geometry={kit.geo('decor.balloons', balloonGeometry)} material={glossy} castShadow />
  </T.Group>
{/if}

{#if on.has('menu_board')}
  <T.Mesh geometry={kit.geo('decor.menu', menuBoardGeometry)} material={matte} position={S.menu_board.at} receiveShadow />
{/if}

{#if on.has('lamp')}
  {#each [-1.6, 1.6] as x, i (x)}
    <T.Group
      position={[S.lamp.at[0] + x, 6.05, S.lamp.at[2]]}
      oncreate={(g: Group) => {
        lamps[i] = g;
      }}
    >
      <T.Mesh geometry={kit.geo(`decor.pendant:${shadeColor}`, () => pendantGeometry(shadeColor))} material={smooth} position.y={-2.6} castShadow />
      <T.Mesh geometry={bulbGeo} material={bulb} position.y={-2.62} />
    </T.Group>
  {/each}
  <T.PointLight position={[0, 3.25, S.lamp.at[2]]} color="#ffcf8a" intensity={kit.high ? 4 : 3} distance={7} decay={2} />
{/if}

{#if on.has('fruit_shelf')}
  <T.Mesh geometry={kit.geo(`decor.shelf:${kit.high}`, () => fruitShelfGeometry(kit.high))} material={flat} position={S.fruit_shelf.at} castShadow receiveShadow />
{/if}

{#if on.has('neon_sign')}
  <T.Group position={S.neon_sign.at}>
    <T.Mesh geometry={kit.geo('decor.neon.plate', plateGeometry)} material={plate} position={[0.04, 0.2, 0]} />
    <T.Mesh geometry={kit.geo('decor.neon.cup', () => neonCupGeometry('cup'))} material={pink} position.z={0.07} />
    <T.Mesh geometry={kit.geo('decor.neon.lid', () => neonCupGeometry('lid'))} material={cyan} position.z={0.07} />
    {#if kit.high}
      <T.Mesh geometry={kit.geo('decor.neon.cupHalo', () => neonCupGeometry('cup', true))} material={pinkHalo} position.z={0.06} />
      <T.Mesh geometry={kit.geo('decor.neon.lidHalo', () => neonCupGeometry('lid', true))} material={cyanHalo} position.z={0.06} />
    {/if}
  </T.Group>
{/if}

{#if on.has('lucky_cat')}
  <T.Group position={S.lucky_cat.at} rotation.y={S.lucky_cat.yaw}>
    <T.Mesh geometry={kit.geo('decor.cat', luckyCatGeometry)} material={smooth} castShadow receiveShadow />
    <T.Group bind:ref={paw} position={[-0.15, 0.4, 0.04]}>
      <T.Mesh geometry={kit.geo('decor.paw', catPawGeometry)} material={smooth} castShadow />
    </T.Group>
  </T.Group>
{/if}

{#if on.has('aquarium')}
  <T.Group position={S.aquarium.at} rotation.y={S.aquarium.yaw}>
    <T.Mesh geometry={kit.geo('decor.aquarium', aquariumBaseGeometry)} material={flat} castShadow receiveShadow />
    {#each FISH as color, i (color)}
      <T.Group
        position={[-0.35 + i * 0.32, 1.12 + i * 0.12, -0.08 + i * 0.08]}
        oncreate={(g: Group) => {
          fish[i] = g;
        }}
      >
        <T.Mesh geometry={kit.geo(`decor.fish:${color}`, () => fishGeometry(color))} material={smooth} />
      </T.Group>
    {/each}
    <T.Mesh geometry={kit.geo('decor.water', waterGeometry)} material={water} position.y={1.21} renderOrder={1} />
    <T.Mesh geometry={kit.geo('decor.tank', tankGeometry)} material={glassBox} position.y={1.29} renderOrder={2} />
  </T.Group>
{/if}
