<script lang="ts">
  import { T, useTask, useThrelte } from '@threlte/core';
  import { interactivity } from '@threlte/extras';
  import { onDestroy, untrack } from 'svelte';
  import { Color, Fog, type DirectionalLight, type PerspectiveCamera, type WebGLRenderer } from 'three';
  import Bins from './Bins.svelte';
  import BlenderModel from './Blender.svelte';
  import Counter from './Counter.svelte';
  import CustomerModel from './Customer.svelte';
  import Decor from './Decor.svelte';
  import Room from './Room.svelte';
  import { approach, swayYaw } from './anim';
  import { provideScene } from './context';
  import { Kit, provideKit } from './kit';
  import { CAMERA_POS, CAMERA_TARGET, NO_FRAMING, partFraming, seatX, shopFraming } from './layout';
  import { SKIN_SCENE, SKIN_STYLES } from './skins';
  import type { StageProps } from './types';

  let p: StageProps = $props();

  const { renderer, scene, dom, invalidate, size } = useThrelte<WebGLRenderer>();
  const kit = provideKit(new Kit(untrack(() => p.quality)));

  const hovered = new Set<string>();
  const ctx = provideScene({
    clock: { t: 0 },
    hover(key, on) {
      if (on) hovered.add(key);
      else hovered.delete(key);
      dom.style.cursor = hovered.size > 0 ? 'pointer' : '';
    },
  });

  const interact = interactivity();
  $effect(() => {
    interact.enabled.set(p.interactive);
    if (!p.interactive) {
      hovered.clear();
      dom.style.cursor = '';
    }
  });

  const style = $derived(SKIN_STYLES[p.look.skin]);
  const sc = $derived(SKIN_SCENE[p.look.skin]);

  $effect(() => {
    scene.background = new Color(style.fog);
    scene.fog = new Fog(style.fog, 16, 40);
    renderer.toneMappingExposure = sc.exposure;
    invalidate();
  });

  const blenderCount = $derived<1 | 2>(p.look.secondBlender ? 2 : 1);
  const blenderSlots = $derived(blenderCount === 2 ? [0, 1] : [0]);

  useTask((dt) => {
    ctx.clock.t += Math.min(dt, 0.1);
  }, { autoInvalidate: false });

  let camera = $state.raw<PerspectiveCamera>();
  const ARM = Math.hypot(CAMERA_POS[0] - CAMERA_TARGET[0], CAMERA_POS[2] - CAMERA_TARGET[2]);
  let yaw = 0;
  function placeCamera(c: PerspectiveCamera) {
    c.position.set(CAMERA_TARGET[0] + Math.sin(yaw) * ARM, CAMERA_POS[1], CAMERA_TARGET[2] + Math.cos(yaw) * ARM);
    c.lookAt(CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2]);
  }
  useTask((dt) => {
    if (!camera) return;
    const target = p.sim === null ? swayYaw(ctx.clock.t, p.reducedMotion) : 0;
    const next = p.reducedMotion ? target : yaw + (target - yaw) * Math.min(1, dt * 2.5);
    if (Math.abs(next - yaw) < 1e-6) return;
    yaw = next;
    placeCamera(camera);
    invalidate();
  }, { autoInvalidate: false });

  let docked = 0;
  let applied = { zoom: 1, shiftX: 0, shiftY: 0, width: 0, height: 0 };
  useTask((dt) => {
    if (!camera) return;
    docked = approach(docked, p.shopDocked && p.sim === null ? 1 : 0, dt, p.reducedMotion);
    const { width, height } = size.current;
    const f = docked === 0 ? NO_FRAMING : partFraming(shopFraming(width, height), docked);
    const a = applied;
    if (a.zoom === f.zoom && a.shiftX === f.shiftX && a.shiftY === f.shiftY && a.width === width && a.height === height) return;
    applied = { ...f, width, height };
    camera.zoom = f.zoom;
    if (f.shiftX === 0 && f.shiftY === 0) camera.clearViewOffset();
    else camera.setViewOffset(width, height, f.shiftX, f.shiftY, width, height);
    camera.updateProjectionMatrix();
    invalidate();
  }, { autoInvalidate: false });

  let since = 0.7;
  useTask((dt) => {
    since += dt;
    if (since < 1) return;
    since = 0;
    const r = renderer.info.render;
    p.onRenderInfo?.({ calls: r.calls, triangles: r.triangles });
  }, { autoInvalidate: false });

  function setupKey(light: DirectionalLight) {
    const cam = light.shadow.camera;
    cam.left = -9.5;
    cam.right = 9.5;
    cam.top = 8.5;
    cam.bottom = -7.5;
    cam.near = 2;
    cam.far = 32;
    cam.updateProjectionMatrix();
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.bias = -0.0004;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 3.5;
  }

  onDestroy(() => {
    dom.style.cursor = '';
    kit.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  });
</script>

<T.PerspectiveCamera makeDefault fov={40} near={0.5} far={70} bind:ref={camera} oncreate={placeCamera} />

<T.HemisphereLight color={sc.sky} groundColor={sc.ground} intensity={sc.hemiIntensity} />
<T.DirectionalLight
  position={[-9, 6.6, 5.5]}
  color={style.light}
  intensity={sc.keyIntensity}
  castShadow={kit.high}
  oncreate={setupKey}
/>
<T.DirectionalLight position={[7, 4.5, 5]} color={sc.fill} intensity={sc.fillIntensity} />

<Room look={p.look} />
<Counter skin={p.look.skin} binCount={p.ingredients.length} />
<Bins
  ingredients={p.ingredients}
  skin={p.look.skin}
  interactive={p.interactive}
  reducedMotion={p.reducedMotion}
  onIngredient={p.onIngredient}
/>
{#each blenderSlots as i (i)}
  <BlenderModel
    index={i}
    count={blenderCount}
    blender={p.sim?.blenders[i] ?? null}
    active={blenderCount === 2 && (p.sim?.activeBlender ?? 0) === i}
    timeMs={p.sim?.timeMs ?? 0}
    blendMs={p.sim?.config.blendMs ?? 1500}
    skin={p.look.skin}
    interactive={p.interactive}
    reducedMotion={p.reducedMotion}
    onBlender={p.onBlender}
  />
{/each}
{#if p.sim}
  {#each p.sim.customers as c (c.id)}
    <CustomerModel
      customer={c}
      timeMs={p.sim.timeMs}
      x={seatX(c.seat, p.sim.config.level.maxCustomers)}
      interactive={p.interactive}
      reducedMotion={p.reducedMotion}
      onServe={p.onServe}
    />
  {/each}
{/if}
<Decor decor={p.look.decor} skin={p.look.skin} reducedMotion={p.reducedMotion} />
