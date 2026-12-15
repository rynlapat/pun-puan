<script lang="ts">
  import { T } from '@threlte/core';
  import type { SkinId } from '@pun-puan/shared';
  import { counterGeometry, counterTube } from './counter';
  import { useKit } from './kit';
  import { SKIN_SCENE } from './skins';

  interface Props { skin: SkinId; binCount: number }
  let { skin, binCount }: Props = $props();

  const kit = useKit();
  const riser = $derived(binCount > 8);
  const geometry = $derived(kit.geo(`counter:${skin}:${riser}`, () => counterGeometry(skin, riser)));
  const glossy = $derived(SKIN_SCENE[skin].glossyFloor);
  const material = $derived(kit.mat({ vc: true, rough: glossy ? 0.28 : 0.55, metal: glossy ? 0.2 : 0 }));
</script>

<T.Mesh {geometry} {material} castShadow receiveShadow />
{#if skin === 'neon'}
  <T.Mesh geometry={kit.geo('counter:tube:pink', () => counterTube('pink'))} material={kit.unlit({ color: '#ff3cac' })} />
  <T.Mesh geometry={kit.geo('counter:tube:cyan', () => counterTube('cyan'))} material={kit.unlit({ color: '#2de2e6' })} />
{/if}
