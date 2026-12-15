<script lang="ts">
  import { T, useTask, useThrelte } from '@threlte/core';
  import type { Blender, IngredientId, SkinId } from '@pun-puan/shared';
  import { onDestroy, untrack } from 'svelte';
  import {
    BoxGeometry, BufferAttribute, CylinderGeometry, OctahedronGeometry, RingGeometry, SphereGeometry,
    type Group, type Mesh,
  } from 'three';
  import { blendProgress, fallProgress, smoothstep } from './anim';
  import { useScene } from './context';
  import { useKit } from './kit';
  import { BLENDER_SCALE, BLENDER_Z, COUNTER_TOP, blenderX } from './layout';
  import { mixColor } from './mix';
  import { box, cyl, merge, pieceGeometry } from './models';
  import { SKIN_STYLES } from './skins';

  interface Props {
    index: number;
    count: 1 | 2;
    blender: Blender | null;
    active: boolean;
    timeMs: number;
    blendMs: number;
    skin: SkinId;
    interactive: boolean;
    reducedMotion: boolean;
    onBlender?: (index: number) => void;
  }
  let { index, count, blender, active, timeMs, blendMs, skin, interactive, reducedMotion, onBlender }: Props = $props();

  const kit = useKit();
  const scene = useScene();
  const { invalidate } = useThrelte();

  const BASE_H = 0.34;
  const COLLAR_H = 0.07;
  const JAR_Y0 = BASE_H + COLLAR_H;
  const JAR_H = 0.78;
  const JAR_R0 = 0.25;
  const JAR_R1 = 0.3;
  const TAPER = (JAR_R1 - JAR_R0) / JAR_H;
  const LID_Y = JAR_Y0 + JAR_H + 0.035;
  const LIQ_R0 = 0.222;
  const LIQ_TAPER = TAPER * Math.cos(Math.PI / 8);
  const FULL = 0.66;
  const DROP = 1.05;
  const APO = Math.cos(Math.PI / 8);
  const SLOTS = [
    { x: -0.07, z: 0.05, yaw: 0.3 },
    { x: 0.08, z: -0.03, yaw: 2.0 },
    { x: -0.03, z: -0.08, yaw: 4.1 },
    { x: 0.05, z: 0.07, yaw: 5.3 },
  ];
  const jarR = (y: number) => JAR_R0 + TAPER * y;

  const G = {
    base: kit.geo('bl.base', () => new CylinderGeometry(0.26, 0.31, BASE_H, 8, 1, false, Math.PI / 8)),
    lamp: kit.geo('bl.lamp', () => new SphereGeometry(0.027, 10, 8)),
    jar: kit.geo('bl.jar', () => new CylinderGeometry(JAR_R1, JAR_R0, JAR_H, 8, 1, true, Math.PI / 8)),
    lid: kit.geo('bl.lid', () => merge([
      { g: cyl(0.318, 0.318, 0.07, 8, false, Math.PI / 8), c: '#2b2d42' },
      { g: cyl(0.07, 0.09, 0.07, 8), c: '#2b2d42', p: [0, 0.07, 0] },
    ])),
    marks: kit.geo('bl.marks', () => merge([0.2, 0.35, 0.5].map((y) => ({ g: box(0.07, 0.012, 0.004), c: '#ffffff', p: [0.075, JAR_Y0 + y, jarR(y) * APO + 0.004] as const })))),
    shine: kit.geo('bl.shine', () => new BoxGeometry(0.035, 0.6, 0.004)),
    aura: kit.geo('bl.aura', () => {
      const g = new CylinderGeometry(0.43, 0.37, 0.95, 24, 1, true).translate(0, JAR_Y0 + 0.455, 0);
      const pos = g.getAttribute('position');
      const col = new Float32Array(pos.count * 4);
      for (let i = 0; i < pos.count; i++) col.set([1, 1, 1, pos.getY(i) < JAR_Y0 + 0.4 ? 0.75 : 0], i * 4);
      g.setAttribute('color', new BufferAttribute(col, 4));
      return g;
    }),
    glow: kit.geo('bl.glow', () => new RingGeometry(0.33, 0.54, 48).rotateX(-Math.PI / 2)),
    ring: kit.geo('bl.ring', () => new RingGeometry(0.58, 0.68, 48).rotateX(-Math.PI / 2)),
    hit: kit.geo('bl.hit', () => new BoxGeometry(0.82, 1.5, 0.82)),
  };
  const fittingsGeometry = (side: number) => merge([
    { g: box(0.25, 0.14, 0.03), c: '#2b2d42', p: [0, 0.17, 0.272], r: [-0.15, 0, 0] },
    { g: cyl(0.045, 0.045, 0.035, 14), c: '#fff8ee', p: [-0.06, 0.17, 0.29], r: [Math.PI / 2 - 0.15, 0, 0] },
    { g: cyl(0.262, 0.275, COLLAR_H, 8, false, Math.PI / 8), c: '#2b2d42', p: [0, BASE_H + COLLAR_H / 2, 0] },
    { g: box(0.06, 0.52, 0.07), c: '#2b2d42', p: [side * (JAR_R1 + 0.09), JAR_Y0 + 0.42, 0] },
    { g: box(0.13, 0.06, 0.06), c: '#2b2d42', p: [side * (JAR_R1 + 0.03), JAR_Y0 + 0.64, 0] },
    { g: box(0.13, 0.06, 0.06), c: '#2b2d42', p: [side * (JAR_R0 + 0.05), JAR_Y0 + 0.2, 0] },
  ]);
  const twinkleGeometry = () => merge([[-0.36, 0.95, 0.12], [0.38, 0.72, 0.1], [-0.3, 0.52, 0.2]].map(([x, y, z]) => ({
    g: new OctahedronGeometry(0.045, 0), c: '#ffffff', p: [x!, JAR_Y0 + y!, z!] as const, s: [0.7, 1.3, 0.7] as const,
  })));

  const liquidGeo = kit.keep(new CylinderGeometry(LIQ_R0, LIQ_R0, 1, 16, 6).translate(0, 0.5, 0));
  const liquidPos = liquidGeo.getAttribute('position');
  const liquidBase = Float32Array.from(liquidPos.array as Float32Array);
  {
    const col = new Float32Array(liquidPos.count * 3);
    for (let i = 0; i < liquidPos.count; i++) {
      const a = Math.atan2(liquidBase[i * 3 + 2]!, liquidBase[i * 3]!);
      const v = 0.7 + 0.6 * (0.5 + 0.5 * Math.sin(2 * a + 8 * liquidBase[i * 3 + 1]!));
      col.set([v, v, v], i * 3);
    }
    liquidGeo.setAttribute('color', new BufferAttribute(col, 3));
  }
  function setLevel(h: number) {
    for (let i = 0; i < liquidPos.count; i++) {
      const y = liquidBase[i * 3 + 1]! * Math.max(h, 0.001);
      const k = (LIQ_R0 + LIQ_TAPER * y) / LIQ_R0;
      liquidPos.setXYZ(i, liquidBase[i * 3]! * k, y, liquidBase[i * 3 + 2]! * k);
    }
    liquidPos.needsUpdate = true;
    liquidGeo.computeBoundingSphere();
  }

  const accent = $derived(SKIN_STYLES[skin].accent);
  const baseMat = $derived(kit.mat({ color: accent, rough: 0.38, flat: true, emissive: active ? accent : undefined, glow: active ? 0.35 : undefined }));
  const partsMat = kit.mat({ vc: true, rough: 0.45 });
  const fruitMat = kit.mat({ vc: true, flat: true, rough: 0.55 });
  const glass = kit.glass();
  const markMat = kit.unlit({ color: '#ffffff', opacity: 0.7 });
  const shineMat = kit.unlit({ color: '#ffffff', opacity: 0.3, additive: true });
  const ringMat = $derived(kit.unlit({ color: accent, opacity: 0.95 }));
  const liquidMat = kit.ownLit({ color: '#ffffff', rough: 0.3, emissive: '#ffffff', glow: 0.06 });
  const swirlMat = kit.ownLit({ color: '#ffffff', rough: 0.3, vc: true, emissive: '#ffffff', glow: 0.05 });
  const lampMat = kit.ownUnlit({ color: '#5c5f7a' });
  const glowMat = kit.ownUnlit({ color: '#63f5b0', additive: true, opacity: 0.5 });
  const auraMat = kit.ownUnlit({ color: '#63f5b0', additive: true, opacity: 0.55, vc: true, double: true });
  const twinkleMat = kit.unlit({ color: '#fff6c2' });

  const side = $derived(count === 2 && index === 0 ? -1 : 1);
  const status = $derived(blender?.status ?? 'idle');

  $effect(() => {
    const c = mixColor(blender?.items ?? []);
    liquidMat.color.set(c);
    liquidMat.emissive.set(c);
    swirlMat.color.set(c);
    swirlMat.emissive.set(c);
    invalidate();
  });
  $effect(() => {
    lampMat.color.set(status === 'ready' ? '#3ddc97' : status === 'blending' ? '#ffb627' : '#5c5f7a');
    liquidMat.emissiveIntensity = status === 'ready' ? 0.28 : 0.06;
    invalidate();
  });

  let slots = $state.raw<{ id: IngredientId; at: number }[]>([]);
  let seeded = false;
  $effect(() => {
    const items = blender?.items ?? [];
    untrack(() => {
      const same = seeded && items.length === slots.length && items.every((id, i) => slots[i]!.id === id);
      if (same) return;
      const now = seeded ? scene.clock.t : -1e9;
      seeded = true;
      slots = items.map((id, i) => (slots[i]?.id === id ? slots[i]! : { id, at: now }));
    });
  });

  const pieces: (Mesh | undefined)[] = [];
  let shaker = $state.raw<Group>();
  let lid = $state.raw<Group>();
  let liquid = $state.raw<Mesh>();
  let glowRing = $state.raw<Mesh>();
  let aura = $state.raw<Mesh>();
  let twinkle = $state.raw<Group>();
  let level = -1;
  let lidOpen = -1;
  let shaking = false;

  useTask((dt) => {
    if (!shaker || !lid || !liquid || !glowRing || !aura) return;
    const t = scene.clock.t;
    const st = blender?.status ?? 'idle';
    const p = blender ? blendProgress(blender, timeMs, blendMs) : 0;
    let moving = false;

    if (st === 'blending' && !reducedMotion) {
      shaker.position.set(Math.sin(t * 63) * 0.012, 0, Math.cos(t * 51) * 0.01);
      shaker.rotation.z = Math.sin(t * 47) * 0.014;
      shaking = true;
      moving = true;
    } else if (shaking) {
      shaker.position.set(0, 0, 0);
      shaker.rotation.z = 0;
      shaking = false;
      moving = true;
    }

    const wantLid = st === 'idle' ? 1 : 0;
    if (lidOpen !== wantLid) {
      lidOpen = reducedMotion || lidOpen < 0 ? wantLid : lidOpen + Math.sign(wantLid - lidOpen) * Math.min(Math.abs(wantLid - lidOpen), dt * 4);
      const e = smoothstep(0, 1, lidOpen);
      lid.position.set(side * 0.78 * e, LID_Y + (0.035 - LID_Y) * e + Math.sin(Math.PI * e) * 0.35, -0.1 * e);
      lid.rotation.z = -side * Math.sin(Math.PI * e) * 0.6;
      moving = true;
    }

    for (let i = 0; i < slots.length; i++) {
      const m = pieces[i];
      const s = slots[i];
      if (!m || !s) continue;
      const slot = SLOTS[i % SLOTS.length]!;
      if (st === 'idle') {
        const f = fallProgress(s.at, t, reducedMotion);
        if (f < 1) moving = true;
        const drop = f < 0.78 ? 1 - (f / 0.78) ** 2 : Math.sin(((f - 0.78) / 0.22) * Math.PI) * 0.06;
        m.position.set(slot.x, JAR_Y0 + 0.015 + i * 0.125 + drop * DROP, slot.z);
        m.rotation.set((1 - f) * 0.9, slot.yaw + (1 - f) * 2.5, 0);
        m.scale.setScalar(0.92);
        m.visible = true;
      } else if (st === 'blending') {
        const k = 1 - smoothstep(0.35, 1, p);
        const spin = reducedMotion ? 0 : t;
        const a = spin * 9 + (i / slots.length) * Math.PI * 2;
        m.position.set(Math.cos(a) * 0.12, JAR_Y0 + Math.max(level, 0) - 0.03 + (i % 2) * 0.04, Math.sin(a) * 0.12);
        m.rotation.set(spin * 5 + i, spin * 7 + i, 0);
        m.scale.setScalar(0.85 * k);
        m.visible = k > 0.02;
        if (!reducedMotion) moving = true;
      } else {
        m.visible = false;
      }
    }

    const want = st === 'idle' ? 0 : st === 'blending' ? 0.06 + (FULL - 0.06) * p : FULL;
    if (Math.abs(want - level) > 1e-4) {
      level = want;
      setLevel(level);
      liquid.visible = level > 0.002;
      moving = true;
    }
    if (st === 'blending' && !reducedMotion) {
      liquid.rotation.y -= dt * 7;
      moving = true;
    }
    glowRing.visible = st === 'ready';
    aura.visible = st === 'ready';
    if (aura.visible && !reducedMotion) {
      const pulse = Math.sin(t * 3);
      glowMat.opacity = 0.42 + 0.2 * pulse;
      auraMat.opacity = 0.45 + 0.15 * pulse;
      moving = true;
    }
    if (twinkle) {
      twinkle.visible = st === 'ready';
      if (twinkle.visible && !reducedMotion) {
        twinkle.rotation.y = Math.sin(t * 0.8) * 0.4;
        twinkle.scale.setScalar(0.75 + 0.25 * Math.sin(t * 4));
      }
    }
    if (moving) invalidate();
  }, { autoInvalidate: false });

  const key = $derived(`blender:${index}`);
  onDestroy(() => {
    scene.hover(key, false);
    for (const x of [liquidGeo, liquidMat, swirlMat, lampMat, glowMat, auraMat]) kit.release(x);
  });
</script>

<T.Group position={[blenderX(index, count), COUNTER_TOP, BLENDER_Z]} scale={BLENDER_SCALE}>
  <T.Group bind:ref={shaker}>
    <T.Mesh geometry={G.base} material={baseMat} position.y={BASE_H / 2} castShadow receiveShadow />
    <T.Mesh geometry={kit.geo(`bl.fit:${side}`, () => fittingsGeometry(side))} material={partsMat} castShadow />
    <T.Mesh geometry={G.lamp} material={lampMat} position={[0.07, 0.17, 0.288]} />

    {#each slots as s, i (i)}
      <T.Mesh
        geometry={kit.geo(`piece:${s.id}:${kit.high}`, () => pieceGeometry(s.id, kit.high))}
        material={fruitMat}
        castShadow
        oncreate={(m: Mesh) => {
          pieces[i] = m;
        }}
      />
    {/each}
    <T.Mesh bind:ref={liquid} geometry={liquidGeo} material={status === 'blending' ? swirlMat : liquidMat} position.y={JAR_Y0} visible={false} />

    <T.Mesh geometry={G.jar} material={glass} position.y={JAR_Y0 + JAR_H / 2} />
    <T.Mesh geometry={G.marks} material={markMat} />
    <T.Mesh
      geometry={G.shine}
      material={shineMat}
      position={[-Math.SQRT1_2 * (jarR(0.42) * APO + 0.005), JAR_Y0 + 0.42, Math.SQRT1_2 * (jarR(0.42) * APO + 0.005)]}
      rotation.y={-Math.PI / 4}
    />

    <T.Group bind:ref={lid} position.y={LID_Y}>
      <T.Mesh geometry={G.lid} material={partsMat} castShadow />
    </T.Group>
  </T.Group>

  <T.Mesh bind:ref={glowRing} geometry={G.glow} material={glowMat} position.y={0.006} visible={false} />
  <T.Mesh bind:ref={aura} geometry={G.aura} material={auraMat} visible={false} renderOrder={3} />
  <T.Group bind:ref={twinkle} visible={false}>
    <T.Mesh geometry={kit.geo('bl.twinkles', twinkleGeometry)} material={twinkleMat} scale.x={side} />
  </T.Group>
  {#if active}
    <T.Mesh geometry={G.ring} material={ringMat} position.y={0.005} />
  {/if}

  <T.Mesh
    geometry={G.hit}
    visible={false}
    position.y={0.75}
    onclick={(e: { stopPropagation(): void }) => {
      e.stopPropagation();
      if (interactive) onBlender?.(index);
    }}
    onpointerenter={() => scene.hover(key, interactive)}
    onpointerleave={() => scene.hover(key, false)}
  />
</T.Group>
