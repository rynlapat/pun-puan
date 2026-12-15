<script lang="ts">
  import type { IngredientId, SkinId } from '@pun-puan/shared';
  import Bin from './Bin.svelte';
  import { useKit } from './kit';
  import { binPosition } from './layout';
  import { binGeometry, iceBinGeometry } from './models';
  import { SKIN_SCENE } from './skins';

  interface Props {
    ingredients: readonly IngredientId[];
    skin: SkinId;
    interactive: boolean;
    reducedMotion: boolean;
    onIngredient?: (id: IngredientId) => void;
  }
  let { ingredients, skin, interactive, reducedMotion, onIngredient }: Props = $props();

  const kit = useKit();
  const tray = $derived(SKIN_SCENE[skin].bin);
  const solid = kit.mat({ vc: true, flat: true, rough: 0.55 });
  const clear = kit.mat({ vc: true, flat: true, rough: 0.08, opacity: 0.72, emissive: '#d6f1ff', glow: 0.22 });
</script>

{#each ingredients as id, i (id)}
  <Bin
    {id}
    position={binPosition(i, ingredients.length)}
    geometry={kit.geo(`bin:${id}:${tray}`, () => binGeometry(id, tray, kit.high))}
    iceGeometry={id === 'ice' ? kit.geo('bin:ice:cubes', iceBinGeometry) : null}
    material={solid}
    iceMaterial={clear}
    {interactive}
    {reducedMotion}
    {onIngredient}
  />
{/each}
