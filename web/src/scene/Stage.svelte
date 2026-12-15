<script lang="ts" module>
  let probed: boolean | null = null;

  export function hasWebGL2(): boolean {
    if (probed !== null) return probed;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      const gl = canvas.getContext('webgl2');
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      probed = gl !== null;
    } catch {
      probed = false;
    }
    return probed;
  }

  export function resetWebGLProbe(): void {
    probed = null;
  }
</script>

<script lang="ts">
  import { Canvas } from '@threlte/core';
  import { onMount } from 'svelte';
  import { ACESFilmicToneMapping, NeutralToneMapping, PCFShadowMap, WebGLRenderer } from 'three';
  import World from './World.svelte';
  import { SKIN_SCENE } from './skins';
  import type { StageProps } from './types';

  let props: StageProps = $props();

  const webgl = hasWebGL2();
  onMount(() => {
    if (!webgl) props.onNoWebGL?.();
  });

  const toneMapping = $derived(SKIN_SCENE[props.look.skin].toneMapping === 'aces' ? ACESFilmicToneMapping : NeutralToneMapping);

  function createRenderer(canvas: HTMLCanvasElement, high: boolean): WebGLRenderer {
    const renderer = new WebGLRenderer({ canvas, antialias: high, alpha: true, powerPreference: 'high-performance' });
    renderer.transmissionResolutionScale = 0.75;
    return renderer;
  }
</script>

<div class="stage" data-testid="stage">
  {#if webgl}
    {#key props.quality}
      <Canvas
        createRenderer={(canvas) => createRenderer(canvas, props.quality === 'high')}
        dpr={props.quality === 'high' ? Math.min(window.devicePixelRatio || 1, 2) : 1}
        shadows={props.quality === 'high' ? PCFShadowMap : false}
        {toneMapping}
      >
        <World {...props} />
      </Canvas>
    {/key}
  {:else}
    <div class="no-webgl">เบราว์เซอร์นี้แสดงภาพ 3 มิติไม่ได้</div>
  {/if}
</div>

<style>
  .stage {
    position: absolute;
    inset: 0;
    isolation: isolate;
    overflow: hidden;
  }
  .stage :global(canvas) {
    touch-action: manipulation;
  }
  .no-webgl {
    display: grid;
    place-items: center;
    height: 100%;
    padding: 2rem;
    box-sizing: border-box;
    background: radial-gradient(120% 90% at 50% 10%, #fff3e2, #fde0cd);
    color: var(--ink-soft);
    font-size: 1.1rem;
    text-align: center;
  }
</style>
