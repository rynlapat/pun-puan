<script lang="ts">
  import { T, useTask, useThrelte } from '@threlte/core';
  import { HTML } from '@threlte/extras';
  import type { Customer } from '@pun-puan/shared';
  import { onDestroy, untrack } from 'svelte';
  import type { BufferGeometry, Group } from 'three';
  import { SEAT_KEYS } from '../lib/hotkeys';
  import { customerPose, leaveProgress, patienceLevel, smoothstep, walkInProgress } from './anim';
  import { useScene } from './context';
  import { useKit } from './kit';
  import { SEAT_Z } from './layout';
  import { merge } from './models';
  import OrderBubble from './OrderBubble.svelte';
  import { armParts, bodyParts, faceParts, hitGeometry, personLook, sparkleGeometry, suitIsShiny, type Face } from './people';

  interface Props {
    customer: Customer;
    timeMs: number;
    x: number;
    interactive: boolean;
    reducedMotion: boolean;
    onServe?: (customerId: number) => void;
  }
  let { customer, timeMs, x, interactive, reducedMotion, onServe }: Props = $props();

  const kit = useKit();
  const scene = useScene();
  const { invalidate, size } = useThrelte();
  const rank = untrack(() => customer.rank);
  const look = untrack(() => personLook(customer.look, customer.rank));
  const seed = untrack(() => customer.id * 1.618);
  const key = untrack(() => `customer:${customer.id}`);

  const parts = bodyParts(look, rank);
  const bodyGeo = kit.keep(merge(parts.matte));
  const shinyGeo = parts.shiny.length ? kit.keep(merge(parts.shiny)) : null;
  const armLGeo = kit.keep(merge(armParts(look, rank, -1)));
  const armRGeo = kit.keep(merge(armParts(look, rank, 1)));
  const sparkleGeo = rank === 'celebrity' ? kit.keep(sparkleGeometry()) : null;
  const hit = kit.geo('person.hit', hitGeometry);

  const matte = kit.ownLit({ vc: true, rough: 0.6 });
  const shiny = kit.ownLit({
    vc: true, rough: rank === 'vip' ? 0.28 : 0.35, metal: rank === 'vip' ? 0.7 : 0,
    emissive: rank === 'celebrity' ? '#ff3cac' : undefined, glow: rank === 'celebrity' ? 0.55 : undefined,
  });
  const sparkleMat = kit.ownUnlit({ color: '#fff3a6' });
  const armMat = suitIsShiny(rank) ? shiny : matte;
  const all = [matte, shiny, sparkleMat];
  const original = [matte, shiny].map((m) => ({ hex: m.emissive.getHex(), k: m.emissiveIntensity }));

  const angry = $derived(customer.mood === 'wrong' || customer.mood === 'timeout');
  const left = $derived(customer.patienceMs > 0 ? customer.leftMs / customer.patienceMs : 0);
  const face = $derived.by((): Face => {
    if (customer.mood === 'served') return 'happy';
    if (angry) return 'angry';
    const level = patienceLevel(left);
    return level === 'ok' ? 'calm' : level === 'warn' ? 'worried' : 'angry';
  });

  let faceGeo = $state.raw<BufferGeometry | null>(null);
  $effect(() => {
    const next = kit.keep(merge(faceParts(face, rank, look, kit.high)));
    untrack(() => {
      kit.release(faceGeo);
      faceGeo = next;
    });
    invalidate();
  });

  $effect(() => {
    const on = angry;
    [matte, shiny].forEach((m, i) => {
      if (on) m.emissive.set('#ff2436');
      else m.emissive.setHex(original[i]!.hex);
      m.emissiveIntensity = on ? 0.42 : original[i]!.k;
    });
    invalidate();
  });

  let opacity = 1;
  let see = false;
  function setOpacity(o: number): boolean {
    if (o === opacity) return false;
    opacity = o;
    const want = o < 0.999;
    for (const m of all) {
      m.opacity = o;
      if (want !== see) {
        m.transparent = want;
        m.needsUpdate = true;
      }
    }
    see = want;
    if (root) root.visible = o > 0.004;
    return true;
  }

  const walk = $derived(walkInProgress(customer.arrivedAtMs, timeMs));
  const leave = $derived(leaveProgress(customer, timeMs));
  const bubbleScale = $derived(Math.min(1.15, Math.max(0.7, $size.height / 800)));
  const bubbleOpacity = $derived(customer.phase === 'waiting' ? (reducedMotion ? walk : smoothstep(0.3, 1, walk)) : 1 - smoothstep(0.75, 1, leave));

  let root = $state.raw<Group>();
  let body = $state.raw<Group>();
  let armL = $state.raw<Group>();
  let armR = $state.raw<Group>();
  let sparkles = $state.raw<Group>();
  let still = false;

  useTask(() => {
    if (!root || !body) return;
    const t = scene.clock.t;
    const pose = customerPose(customer, timeMs, x, reducedMotion);
    const moved = root.position.x !== pose.x || root.position.z !== pose.z || root.rotation.y !== pose.yaw;
    root.position.set(pose.x, 0, pose.z);
    root.rotation.y = pose.yaw;
    let changed = setOpacity(pose.opacity) || moved;

    if (reducedMotion) {
      if (!still) {
        body.position.set(0, 0, 0);
        body.rotation.set(0, 0, 0);
        armL?.rotation.set(0, 0, 0);
        armR?.rotation.set(0, 0, 0);
        sparkles?.rotation.set(0, 0, 0);
        sparkles?.scale.setScalar(1);
        still = true;
        changed = true;
      }
    } else {
      still = false;
      let bob = 0;
      let shake = 0;
      let swing = 0;
      let tilt = 0;
      const cheering = customer.phase === 'leaving' && customer.mood === 'served';
      if (pose.moving) {
        bob = Math.abs(Math.sin(t * 13)) * 0.08;
        swing = Math.sin(t * 13) * 0.6;
      } else if (cheering) {
        bob = Math.abs(Math.sin(t * 6.5)) * 0.2;
        swing = -2.3 - Math.abs(Math.sin(t * 6.5)) * 0.4;
      } else if (angry) {
        shake = Math.sin(t * 40) * 0.045;
      } else if (left < 0.25) {
        bob = Math.abs(Math.sin(t * 9 + seed)) * 0.03;
        tilt = Math.sin(t * 9 + seed) * 0.025;
      } else {
        bob = Math.sin(t * 2.1 + seed) * 0.012;
        tilt = Math.sin(t * 1.3 + seed) * 0.035;
      }
      body.position.set(shake, bob, 0);
      body.rotation.z = tilt + shake * 0.8;
      if (armL && armR) {
        armL.rotation.x = swing;
        armR.rotation.x = cheering ? swing : -swing;
      }
      if (sparkles) {
        sparkles.rotation.y = t * 1.3;
        sparkles.scale.setScalar(0.8 + 0.2 * Math.sin(t * 5));
      }
      changed = true;
    }
    if (changed) invalidate();
  }, { autoInvalidate: false });

  onDestroy(() => {
    scene.hover(key, false);
    for (const x of [...all, bodyGeo, shinyGeo, armLGeo, armRGeo, sparkleGeo, faceGeo]) kit.release(x);
  });
</script>

<T.Group bind:ref={root}>
  <T.Group bind:ref={body}>
    <T.Mesh geometry={bodyGeo} material={matte} castShadow receiveShadow />
    {#if shinyGeo}
      <T.Mesh geometry={shinyGeo} material={shiny} castShadow />
    {/if}
    {#if faceGeo}
      <T.Mesh geometry={faceGeo} material={matte} />
    {/if}
    <T.Group bind:ref={armL} position={[-0.36, 1.28, 0]}>
      <T.Mesh geometry={armLGeo} material={armMat} castShadow />
    </T.Group>
    <T.Group bind:ref={armR} position={[0.36, 1.28, 0]}>
      <T.Mesh geometry={armRGeo} material={armMat} castShadow />
    </T.Group>
    {#if sparkleGeo}
      <T.Group bind:ref={sparkles}>
        <T.Mesh geometry={sparkleGeo} material={sparkleMat} />
      </T.Group>
    {/if}
  </T.Group>

  <T.Mesh
    geometry={hit}
    visible={false}
    position.y={1.1}
    onclick={(e: { stopPropagation(): void }) => {
      e.stopPropagation();
      if (interactive && customer.phase === 'waiting') onServe?.(customer.id);
    }}
    onpointerenter={() => scene.hover(key, interactive && customer.phase === 'waiting')}
    onpointerleave={() => scene.hover(key, false)}
  />
</T.Group>

<HTML position={[x, 2.4, SEAT_Z]} zIndexRange={[40, 10]}>
  <OrderBubble
    {customer}
    seatKey={SEAT_KEYS[customer.seat]}
    {interactive}
    {reducedMotion}
    opacity={bubbleOpacity}
    scale={bubbleScale}
    {onServe}
  />
</HTML>
