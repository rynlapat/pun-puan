<script lang="ts">
  import { T } from '@threlte/core';
  import type { SkinId } from '@pun-puan/shared';
  import { useKit } from './kit';
  import { BACK_WALL_Z } from './layout';
  import {
    architectureGeometry, backdropGeometry, floorGeometry, lanternGeometry, neonGridGeometry, neonStrip,
    outsideGeometry, propsGeometry, skyDisc,
  } from './room';
  import { SKIN_SCENE, SKIN_STYLES } from './skins';
  import type { SceneLook } from './types';

  interface Props { look: SceneLook }
  let { look }: Props = $props();

  const kit = useKit();
  const skin = $derived<SkinId>(look.skin);
  const sc = $derived(SKIN_SCENE[skin]);
  const st = $derived(SKIN_STYLES[skin]);

  const floor = $derived(kit.geo(`floor:${skin}`, () => floorGeometry(skin)));
  const arch = $derived(kit.geo(`arch:${skin}`, () => architectureGeometry(skin)));
  const outside = $derived(kit.geo(`outside:${skin}`, () => outsideGeometry(skin)));
  const backdrop = $derived(kit.geo(`backdrop:${skin}`, () => backdropGeometry(skin)));
  const extras = $derived(skin === 'neon' ? null : kit.geo(`props:${skin}`, () => propsGeometry(skin, kit.high)!));
  const sky = $derived(skyDisc(skin));

  const floorMat = $derived(kit.mat({ vc: true, rough: sc.glossyFloor ? 0.2 : 0.82, metal: sc.glossyFloor ? 0.3 : 0 }));
  const wallMat = kit.mat({ vc: true, rough: 0.9 });
  const propMat = kit.mat({ vc: true, rough: 0.6, flat: true });
  const outsideMat = kit.mat({ vc: true, rough: 0.9, flat: true, fog: false });
  const backdropMat = kit.unlit({ vc: true, tone: false });
  const lanternMat = kit.mat({ vc: true, rough: 0.7, emissive: '#ff6a2c', glow: 0.55 });
  const pinkTube = kit.unlit({ color: '#ff3cac' });
  const cyanTube = kit.unlit({ color: '#2de2e6' });
  const gridMat = kit.unlit({ vc: true, opacity: 0.32 });
</script>

<T.Mesh geometry={floor} material={floorMat} receiveShadow />
<T.Mesh geometry={arch} material={wallMat} receiveShadow />

<T.Mesh geometry={outside} material={outsideMat} />
<T.Mesh geometry={backdrop} material={backdropMat} />
{#if sky}
  <T.Mesh geometry={kit.geo(`sky:${skin}`, sky.make)} material={kit.unlit({ color: sky.color })} />
{/if}

{#if extras}
  <T.Mesh geometry={extras} material={propMat} castShadow receiveShadow />
{/if}

{#if skin === 'japan'}
  <T.Mesh geometry={kit.geo('lanterns', lanternGeometry)} material={lanternMat} castShadow />
  <T.PointLight position={[1.45, 3.1, BACK_WALL_Z + 1]} color="#ffb070" intensity={kit.high ? 3 : 2} distance={6} decay={2} />
{/if}

{#if skin === 'neon'}
  <T.Mesh geometry={kit.geo('neon:pink', () => neonStrip('pink'))} material={pinkTube} />
  <T.Mesh geometry={kit.geo('neon:cyan', () => neonStrip('cyan'))} material={cyanTube} />
  <T.Mesh geometry={kit.geo('neon:grid', neonGridGeometry)} material={gridMat} />
  <T.PointLight position={[-3.4, 2.3, -3.4]} color={st.accent} intensity={9} distance={10} decay={2} />
  <T.PointLight position={[3.8, 2.3, -3.4]} color={sc.accent2} intensity={9} distance={10} decay={2} />
  <T.PointLight position={[0, 2.6, 2.2]} color="#8f7dff" intensity={5} distance={9} decay={2} />
  <T.PointLight position={[0, 0.12, 2.5]} color={sc.accent2} intensity={6} distance={4.5} decay={2} />
{/if}
