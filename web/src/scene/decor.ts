import type { DecorId, IngredientId } from '@pun-puan/shared';
import { BoxGeometry, type BufferGeometry } from 'three';
import { BACK_WALL_Z, COUNTER_TOP } from './layout';
import { aim, box, cone, cyl, disc, ico, merge, mixHex, pileParts, sphere, torus, type Part, type V3 } from './models';

const Z = BACK_WALL_Z;

export const DECOR_SPOTS: Record<DecorId, { at: [number, number, number]; yaw: number }> = {
  plant: { at: [-3.3, 0, Z + 0.5], yaw: 0 },
  balloons: { at: [-4.12, COUNTER_TOP, 0.2], yaw: 0 },
  menu_board: { at: [-2.05, 2.72, Z + 0.04], yaw: 0 },
  lamp: { at: [0, 0, -0.15], yaw: 0 },
  fruit_shelf: { at: [-6.4, 0, Z + 0.3], yaw: 0 },
  neon_sign: { at: [0.45, 2.95, Z + 0.05], yaw: 0 },
  lucky_cat: { at: [3.98, COUNTER_TOP, 0.18], yaw: -0.4 },
  aquarium: { at: [5.55, 0, -3.0], yaw: -0.38 },
};

export function plantGeometry(detail: boolean): BufferGeometry {
  const parts: Part[] = [
    { g: cyl(0.3, 0.22, 0.5, 10), c: '#c8643c', p: [0, 0.25, 0] },
    { g: cyl(0.335, 0.33, 0.08, 10), c: '#d97a4f', p: [0, 0.5, 0] },
    { g: cyl(0.29, 0.29, 0.02, 10), c: '#4a3424', p: [0, 0.52, 0] },
  ];
  const greens = ['#3f9b4f', '#4fae5c', '#2f8a43', '#5cbf66'];
  const n = detail ? 8 : 3;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + 0.4;
    const lean = detail ? 0.55 + (i % 3) * 0.22 : 0.4;
    const h = 0.75 + (i % 3) * 0.28;
    const dir: V3 = [Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)];
    const tip: V3 = [dir[0] * h, 0.52 + dir[1] * h, dir[2] * h];
    if (detail) parts.push({ g: cyl(0.012, 0.016, h, 4), c: '#3a7a3a', q: aim(dir), p: [tip[0] / 2, 0.52 + (tip[1] - 0.52) / 2, tip[2] / 2] });
    parts.push({
      g: sphere(detail ? 0.24 : 0.36, 8, 6), c: greens[i % greens.length]!,
      s: detail ? [1, 0.14, 0.62] : [1, 0.75, 1], q: aim([dir[0], dir[1] + 1.2, dir[2]]), p: tip,
    });
  }
  return merge(parts);
}

const BALLOONS: { at: V3; c: string }[] = [
  { at: [-0.25, 2.55, -0.05], c: '#ffb627' },
  { at: [0.2, 2.75, 0.05], c: '#ff5d73' },
  { at: [-0.05, 3.1, -0.15], c: '#3ddc97' },
  { at: [0.38, 3.2, -0.2], c: '#5b5fef' },
  { at: [-0.4, 3.0, 0.1], c: '#ff8fa3' },
];

export function balloonGeometry(): BufferGeometry {
  const parts: Part[] = [{ g: cyl(0.08, 0.1, 0.12, 8), c: '#5c5f7a', p: [0, 0.06, 0] }];
  for (const { at, c } of BALLOONS) {
    const top: V3 = [at[0], at[1] - COUNTER_TOP - 0.25, at[2]];
    const len = Math.hypot(top[0], top[1] - 0.12, top[2]);
    parts.push(
      { g: sphere(0.24, 14, 10), c, s: [1, 1.18, 1], p: [top[0], top[1] + 0.27, top[2]] },
      { g: cone(0.05, 0.07, 6), c: mixHex(c, '#000000', 0.15), p: [top[0], top[1] - 0.02, top[2]] },
      { g: cyl(0.006, 0.006, len, 3), c: '#fff6ea', q: aim([top[0], top[1] - 0.12, top[2]]), p: [top[0] / 2, 0.12 + (top[1] - 0.12) / 2, top[2] / 2] },
    );
  }
  return merge(parts);
}

export function menuBoardGeometry(): BufferGeometry {
  const chalk = '#f6f1e4';
  const fruit = ['#f4d35e', '#e63946', '#f8a13f', '#8dbf3f'];
  const parts: Part[] = [
    { g: box(2.0, 1.4, 0.06), c: '#9b6b40', p: [0, 0, 0.03] },
    { g: box(1.84, 1.24, 0.07), c: '#2f4a3f', p: [0, 0, 0.04] },
    { g: box(0.9, 0.06, 0.08), c: chalk, p: [-0.2, 0.46, 0.04] },
    { g: box(0.16, 0.06, 0.08), c: '#ff8fa3', p: [0.38, 0.46, 0.04] },
  ];
  fruit.forEach((c, i) => {
    const y = 0.2 - i * 0.2;
    parts.push(
      { g: disc(0.045, 10), c, p: [-0.72, y, 0.081] },
      { g: box(0.62 - (i % 2) * 0.14, 0.03, 0.08), c: chalk, p: [-0.32 - (i % 2) * 0.07, y, 0.04] },
      { g: box(0.12, 0.03, 0.08), c: '#ffd66b', p: [0.18, y, 0.04] },
    );
  });
  const cup: [V3, V3][] = [[[0.48, -0.35, 0], [0.56, 0.1, 0]], [[0.8, -0.35, 0], [0.72, 0.1, 0]], [[0.48, -0.35, 0], [0.8, -0.35, 0]], [[0.45, 0.1, 0], [0.83, 0.1, 0]], [[0.68, 0.1, 0], [0.76, 0.34, 0]]];
  for (const [a, b] of cup) {
    const d: V3 = [b[0] - a[0], b[1] - a[1], 0];
    parts.push({ g: box(0.028, Math.hypot(d[0], d[1]), 0.08), c: chalk, q: aim(d), p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.04] });
  }
  parts.push({ g: box(0.24, 0.16, 0.075), c: '#ff8fa3', p: [0.64, -0.17, 0.04] });
  return merge(parts);
}

export function pendantGeometry(shade: string): BufferGeometry {
  return merge([
    { g: cyl(0.01, 0.01, 2.4, 4), c: '#2b2d42', p: [0, 1.4, 0] },
    { g: cyl(0.05, 0.05, 0.1, 8), c: '#2b2d42', p: [0, 0.27, 0] },
    { g: sphere(0.27, 16, 8, 0, Math.PI / 2), c: shade, p: [0, -0.02, 0], s: [1, 0.85, 1] },
  ]);
}

export function fruitShelfGeometry(detail: boolean): BufferGeometry {
  const wood = '#b07a4a';
  const dark = '#94643a';
  const parts: Part[] = [
    { g: box(0.06, 2.1, 0.5), c: dark, p: [-0.65, 1.05, 0] },
    { g: box(0.06, 2.1, 0.5), c: dark, p: [0.65, 1.05, 0] },
    { g: box(1.3, 2.1, 0.03), c: dark, p: [0, 1.05, -0.24] },
    ...[0.12, 0.8, 1.48].map((y): Part => ({ g: box(1.34, 0.05, 0.5), c: wood, p: [0, y, 0] })),
    { g: box(1.36, 0.06, 0.52), c: wood, p: [0, 2.1, 0] },
  ];
  const rows: [IngredientId, IngredientId][] = [['pineapple', 'coconut'], ['mango', 'watermelon'], ['strawberry', 'banana']];
  rows.forEach(([a, b], r) => {
    const y = 0.145 + r * 0.68;
    parts.push(...pileParts(a, [-0.32, y, 0.02], detail, 0.82), ...pileParts(b, [0.32, y, 0.02], detail, 0.82));
  });
  return merge(parts);
}

export function neonCupGeometry(part: 'cup' | 'lid', halo = false): BufferGeometry {
  const r = halo ? 0.07 : 0.026;
  const seg = (a: V3, b: V3): Part => {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    return { g: cyl(r, r, Math.hypot(...d), 8), c: '#ffffff', q: aim(d), p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] };
  };
  if (part === 'cup') {
    return merge([
      seg([-0.36, 0.2, 0], [-0.25, -0.55, 0]),
      seg([0.36, 0.2, 0], [0.25, -0.55, 0]),
      seg([-0.25, -0.55, 0], [0.25, -0.55, 0]),
      seg([-0.42, 0.2, 0], [0.42, 0.2, 0]),
      seg([-0.2, -0.15, 0], [0.2, -0.15, 0]),
    ]);
  }
  return merge([
    { g: torus(0.36, r, 8, 24, Math.PI), c: '#ffffff', p: [0, 0.22, 0] },
    seg([0.1, 0.58, 0], [0.26, 0.92, 0]),
    seg([0.26, 0.92, 0], [0.46, 0.96, 0]),
  ]);
}

export function luckyCatGeometry(): BufferGeometry {
  const white = '#fbf7f0';
  return merge([
    { g: box(0.42, 0.06, 0.36), c: '#d64545', p: [0, 0.03, 0] },
    { g: sphere(0.19, 14, 10), c: white, s: [1, 1.12, 0.92], p: [0, 0.27, 0] },
    { g: sphere(0.17, 14, 10), c: white, p: [0, 0.56, 0.01] },
    { g: cone(0.06, 0.11, 4), c: white, p: [-0.1, 0.71, 0], r: [0, 0, 0.3] },
    { g: cone(0.06, 0.11, 4), c: white, p: [0.1, 0.71, 0], r: [0, 0, -0.3] },
    { g: cone(0.035, 0.07, 4), c: '#ff9aa8', p: [-0.1, 0.71, 0.03], r: [0, 0, 0.3] },
    { g: cone(0.035, 0.07, 4), c: '#ff9aa8', p: [0.1, 0.71, 0.03], r: [0, 0, -0.3] },
    { g: torus(0.035, 0.009, 4, 8, Math.PI), c: '#2b2d42', p: [-0.06, 0.58, 0.16] },
    { g: torus(0.035, 0.009, 4, 8, Math.PI), c: '#2b2d42', p: [0.06, 0.58, 0.16] },
    { g: sphere(0.018, 6, 4), c: '#ff7a8a', p: [0, 0.53, 0.175] },
    { g: torus(0.15, 0.024, 6, 18), c: '#e23b3b', p: [0, 0.41, 0], r: [Math.PI / 2, 0, 0] },
    { g: sphere(0.04, 8, 6), c: '#f5c542', p: [0, 0.37, 0.16] },
    { g: cyl(0.08, 0.08, 0.025, 12), c: '#f5c542', s: [1, 1, 1.5], p: [0.09, 0.24, 0.19], r: [Math.PI / 2, 0, 0] },
    { g: sphere(0.06, 8, 6), c: white, p: [0.12, 0.2, 0.15] },
    { g: disc(0.05, 10), c: '#f2a65a', p: [0.08, 0.36, 0.14] },
  ]);
}

export function catPawGeometry(): BufferGeometry {
  return merge([
    { g: cyl(0.05, 0.055, 0.2, 8), c: '#fbf7f0', p: [0, 0.1, 0] },
    { g: sphere(0.06, 8, 6), c: '#fbf7f0', p: [0, 0.21, 0.01] },
    { g: sphere(0.028, 6, 4), c: '#ff9aa8', p: [0, 0.22, 0.06] },
  ]);
}

export function aquariumBaseGeometry(): BufferGeometry {
  return merge([
    { g: box(1.5, 0.8, 0.72), c: '#b07a4a', p: [0, 0.4, 0] },
    { g: box(0.02, 0.6, 0.02), c: '#8a5a33', p: [0, 0.4, 0.365] },
    { g: box(1.52, 0.05, 0.74), c: '#8a5a33', p: [0, 0.825, 0] },
    { g: box(1.36, 0.08, 0.56), c: '#e8d7b0', p: [0, 0.89, 0] },
    { g: ico(0.12, 0), c: '#8f8a80', p: [-0.4, 0.96, -0.05] },
    { g: ico(0.08, 0), c: '#a19b8f', p: [0.45, 0.94, 0.08] },
    ...[-0.5, -0.2, 0.3].map((x, i): Part => ({ g: cone(0.06, 0.45 + i * 0.1, 5), c: i % 2 ? '#3f9b4f' : '#56b35f', p: [x, 1.15 + i * 0.05, -0.12 + i * 0.05] })),
    { g: box(1.44, 0.06, 0.64), c: '#2b2d42', p: [0, 1.75, 0] },
  ]);
}

export function fishGeometry(color: string): BufferGeometry {
  return merge([
    { g: sphere(0.06, 8, 6), c: color, s: [1.45, 0.85, 0.55] },
    { g: cone(0.05, 0.07, 3), c: mixHex(color, '#ffffff', 0.25), s: [1, 1, 0.3], p: [-0.105, 0, 0], r: [0, 0, Math.PI / 2] },
    { g: sphere(0.012, 4, 3), c: '#2b2d42', p: [0.055, 0.015, 0.028] },
  ]);
}

export const tankGeometry = (): BoxGeometry => new BoxGeometry(1.42, 0.86, 0.62);
export const plateGeometry = (): BoxGeometry => new BoxGeometry(1.22, 1.78, 0.03);
export const waterGeometry = (): BoxGeometry => new BoxGeometry(1.36, 0.7, 0.56);
