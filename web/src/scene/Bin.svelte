<script module lang="ts">
  let binCount = 0;
</script>

<script lang="ts">
  import { T, useTask, useThrelte } from '@threlte/core';
  import type { IngredientId } from '@pun-puan/shared';
  import { onDestroy } from 'svelte';
  import { BoxGeometry, type BufferGeometry, type Group, type Material } from 'three';
  import { useScene } from './context';
  import { useKit } from './kit';

  interface Props {
    id: IngredientId;
    position: [number, number, number];
    geometry: BufferGeometry;
    iceGeometry: BufferGeometry | null;
    material: Material;
    iceMaterial: Material;
    interactive: boolean;
    reducedMotion: boolean;
    onIngredient?: (id: IngredientId) => void;
  }
  let { id, position, geometry, iceGeometry, material, iceMaterial, interactive, reducedMotion, onIngredient }: Props = $props();

  const kit = useKit();
  const scene = useScene();
  const { invalidate } = useThrelte();
  const hit = kit.geo('bin:hit', () => new BoxGeometry(0.88, 0.34, 0.56));
  const key = `bin:${(binCount += 1)}`;

  let group = $state.raw<Group>();
  let hovered = false;
  let lift = 0;
  let pop = 0;

  useTask((dt) => {
    if (!group) return;
    const want = hovered && interactive ? 1 : 0;
    const before = lift + pop;
    lift = reducedMotion ? want : lift + (want - lift) * Math.min(1, dt * 14);
    if (Math.abs(lift - want) < 0.002) lift = want;
    pop = Math.max(0, pop - dt * 3.5);
    if (before === 0 && lift === 0 && pop === 0) return;
    group.position.y = position[1] + lift * 0.05;
    group.scale.setScalar(1 + lift * 0.03 + (reducedMotion ? 0 : Math.sin(pop * Math.PI) * 0.09));
    invalidate();
  }, { autoInvalidate: false });

  function tap() {
    if (!interactive) return;
    onIngredient?.(id);
    pop = 1;
    invalidate();
  }

  onDestroy(() => scene.hover(key, false));
</script>

<T.Group bind:ref={group} {position}>
  <T.Mesh {geometry} {material} castShadow receiveShadow />
  {#if iceGeometry}
    <T.Mesh geometry={iceGeometry} material={iceMaterial} />
  {/if}
  <T.Mesh
    geometry={hit}
    visible={false}
    position.y={0.15}
    onclick={(e: { stopPropagation(): void }) => {
      e.stopPropagation();
      tap();
    }}
    onpointerenter={() => {
      hovered = true;
      scene.hover(key, interactive);
      invalidate();
    }}
    onpointerleave={() => {
      hovered = false;
      scene.hover(key, false);
      invalidate();
    }}
  />
</T.Group>
