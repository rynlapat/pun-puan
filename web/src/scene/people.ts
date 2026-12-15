import type { RankId } from '@pun-puan/shared';
import { BoxGeometry, CapsuleGeometry, CylinderGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry } from 'three';
import { merge, place, star, type Part } from './models';

const SKIN_TONES = ['#f8dcc2', '#efc39a', '#d9a273', '#b57a4f', '#8a5a3b'] as const;
const HAIR = ['#2a1d16', '#4a3122', '#7a4b2a', '#1d1c26', '#c4874a', '#9a3b2e'] as const;
const TEES = ['#ff8fa3', '#6ec1e4', '#ffc857', '#8bd17c', '#c3a6ff', '#ff9f68', '#5bc0be'] as const;
const PACKS = ['#ff5d73', '#ffb627', '#5b8def', '#3ddc97'] as const;
const TIES = ['#d64545', '#2b4c9b', '#1f7a5c', '#7e4bc6'] as const;
const INK = '#2b2d42';

const frac = (v: number) => v - Math.floor(v);

export interface PersonLook {
  skin: string;
  hair: string;
  top: string;
  bottom: string;
  acc: string;
  acc2: string;
  bun: boolean;
}

export function personLook(look: number, rank: RankId): PersonLook {
  const l = Number.isFinite(look) ? frac(Math.abs(look)) : 0;
  const pick = <T>(arr: readonly T[], k: number): T => arr[Math.floor(frac(l * k + 0.31 * k) * arr.length) % arr.length]!;
  const base = {
    skin: SKIN_TONES[Math.min(SKIN_TONES.length - 1, Math.floor(l * SKIN_TONES.length))]!,
    hair: pick(HAIR, 7.31),
    bun: frac(l * 3.7) > 0.62,
  };
  switch (rank) {
    case 'student':
      return { ...base, top: '#f7f8fb', bottom: '#26335e', acc: pick(PACKS, 5.9), acc2: INK };
    case 'regular':
      return { ...base, top: pick(TEES, 13.7), bottom: '#41598a', acc: INK, acc2: INK };
    case 'office':
      return { ...base, top: '#d7e8fb', bottom: '#3b3f56', acc: pick(TIES, 4.3), acc2: INK };
    case 'premium':
      return { ...base, top: '#7e4bc6', bottom: '#2f2346', acc: '#3a2463', acc2: '#c9a6ff' };
    case 'vip':
      return { ...base, top: '#e2b33c', bottom: '#c99a2e', acc: '#ffe27a', acc2: '#16161f' };
    case 'celebrity':
      return { ...base, top: '#ff6fb5', bottom: '#fff4fa', acc: '#ff3cac', acc2: '#fff1a8' };
  }
}

export type Face = 'happy' | 'calm' | 'worried' | 'angry';

export const suitIsShiny = (rank: RankId) => rank === 'vip';
const HEAD_Y = 1.72;

export function bodyParts(look: PersonLook, rank: RankId): { matte: Part[]; shiny: Part[] } {
  const matte: Part[] = [];
  const shiny: Part[] = [];
  const cloth = suitIsShiny(rank) ? shiny : matte;
  cloth.push(
    { g: new CapsuleGeometry(0.1, 0.32, 4, 8), c: look.bottom, p: [-0.12, 0.26, 0] },
    { g: new CapsuleGeometry(0.1, 0.32, 4, 8), c: look.bottom, p: [0.12, 0.26, 0] },
    { g: new CapsuleGeometry(0.31, 0.42, 6, 16), c: look.top, p: [0, 0.94, 0] },
  );
  matte.push(
    { g: new SphereGeometry(0.27, 20, 14), c: look.skin, p: [0, HEAD_Y, 0] },
    { g: new SphereGeometry(0.287, 20, 10, 0, Math.PI * 2, 0, 1.3), c: look.hair, p: [0, HEAD_Y + 0.015, -0.01], r: [-0.35, 0, 0] },
  );
  if (look.bun && rank !== 'premium') matte.push({ g: new SphereGeometry(0.11, 10, 8), c: look.hair, p: [0, HEAD_Y + 0.27, -0.1] });
  const collarV = (c: string): Part => ({ g: new CylinderGeometry(0.13, 0.001, 0.26, 3, 1, false, Math.PI), c, p: [0, 1.27, 0.288], s: [1, 1, 0.25] });
  switch (rank) {
    case 'student':
      matte.push(
        { g: new BoxGeometry(0.52, 0.58, 0.24), c: look.acc, p: [0, 1.0, -0.36] },
        { g: new BoxGeometry(0.07, 0.62, 0.03), c: look.acc2, p: [-0.16, 1.12, 0.275], r: [-0.22, 0, 0] },
        { g: new BoxGeometry(0.07, 0.62, 0.03), c: look.acc2, p: [0.16, 1.12, 0.275], r: [-0.22, 0, 0] },
      );
      break;
    case 'office':
      matte.push(
        { g: new BoxGeometry(0.075, 0.34, 0.025), c: look.acc, p: [0, 1.1, 0.312] },
        { g: new BoxGeometry(0.075, 0.06, 0.035), c: look.acc, p: [0, 1.3, 0.305] },
        { g: new TorusGeometry(0.062, 0.012, 6, 16), c: INK, p: [-0.098, HEAD_Y + 0.03, 0.268] },
        { g: new TorusGeometry(0.062, 0.012, 6, 16), c: INK, p: [0.098, HEAD_Y + 0.03, 0.268] },
        { g: new BoxGeometry(0.06, 0.014, 0.014), c: INK, p: [0, HEAD_Y + 0.035, 0.272] },
      );
      break;
    case 'premium':
      matte.push(
        collarV('#ffffff'),
        ...place([
          { g: new CylinderGeometry(0.37, 0.37, 0.025, 20), c: look.acc, p: [0, 0.2, 0] },
          { g: new CylinderGeometry(0.2, 0.225, 0.2, 16), c: look.acc, p: [0, 0.3, 0] },
          { g: new CylinderGeometry(0.228, 0.228, 0.055, 16), c: look.acc2, p: [0, 0.235, 0] },
        ], [0.02, HEAD_Y + 0.02, 0], 0.1, 1, -0.08),
      );
      break;
    case 'vip':
      matte.push(
        collarV(look.acc2),
        ...[-0.1, 0.1].map((x): Part => ({ g: new CylinderGeometry(0.068, 0.068, 0.03, 14), c: look.acc2, p: [x, HEAD_Y + 0.035, 0.258], r: [Math.PI / 2, 0, 0], s: [1.15, 1, 0.8] })),
        { g: new BoxGeometry(0.06, 0.014, 0.014), c: look.acc2, p: [0, HEAD_Y + 0.045, 0.272] },
      );
      shiny.push({ g: new TorusGeometry(0.2, 0.014, 5, 20), c: look.acc, p: [0, 1.33, 0.07], r: [Math.PI / 2 - 0.55, 0, 0] });
      break;
    case 'celebrity':
      shiny.push(
        { g: star(0.095, 0.045, 0.028).center(), c: look.acc, p: [-0.105, HEAD_Y + 0.035, 0.262], r: [0, 0, 0.15] },
        { g: star(0.095, 0.045, 0.028).center(), c: look.acc, p: [0.105, HEAD_Y + 0.035, 0.262], r: [0, 0, -0.15] },
        { g: new BoxGeometry(0.06, 0.014, 0.014), c: look.acc, p: [0, HEAD_Y + 0.045, 0.272] },
      );
      break;
    case 'regular':
      break;
  }
  return { matte, shiny };
}

export function armParts(look: PersonLook, rank: RankId, side: -1 | 1): Part[] {
  return [
    { g: new CapsuleGeometry(0.075, 0.36, 4, 8), c: look.top, p: [side * 0.02, -0.25, 0], r: [0, 0, side * 0.12] },
    { g: new SphereGeometry(0.08, 8, 6), c: rank === 'vip' ? look.acc : look.skin, p: [side * 0.05, -0.52, 0.02] },
  ];
}

export function faceParts(face: Face, rank: RankId, look: PersonLook, detail: boolean): Part[] {
  const y = HEAD_Y;
  const shades = rank === 'vip' || rank === 'celebrity';
  const parts: Part[] = [];
  if (!shades) {
    for (const x of [-0.095, 0.095]) {
      if (face === 'happy') parts.push({ g: new TorusGeometry(0.034, 0.011, 4, 10, Math.PI), c: INK, p: [x, y + 0.02, 0.245] });
      else parts.push({ g: new SphereGeometry(0.034, 10, 8), c: INK, p: [x, y + 0.03, 0.242] });
    }
    if (detail && face !== 'happy') {
      parts.push(
        { g: new SphereGeometry(0.012, 6, 4), c: '#ffffff', p: [-0.085, y + 0.045, 0.272] },
        { g: new SphereGeometry(0.012, 6, 4), c: '#ffffff', p: [0.105, y + 0.045, 0.272] },
      );
    }
  }
  if (face === 'angry' || face === 'worried') {
    const k = face === 'angry' ? 1 : -1;
    parts.push(
      { g: new BoxGeometry(0.09, 0.022, 0.02), c: look.hair, p: [-0.095, y + 0.125, 0.236], r: [0, 0, -0.38 * k] },
      { g: new BoxGeometry(0.09, 0.022, 0.02), c: look.hair, p: [0.095, y + 0.125, 0.236], r: [0, 0, 0.38 * k] },
    );
  }
  const smile = () => new TorusGeometry(0.052, 0.013, 5, 12, Math.PI);
  if (face === 'happy' || face === 'calm') parts.push({ g: smile(), c: INK, p: [0, y - 0.075, 0.25], r: [0, 0, Math.PI], s: face === 'happy' ? 1.25 : 0.9 });
  else if (face === 'worried') parts.push({ g: new BoxGeometry(0.075, 0.018, 0.02), c: INK, p: [0, y - 0.09, 0.258] });
  else parts.push({ g: smile(), c: INK, p: [0, y - 0.125, 0.245], s: 0.85 });
  if (detail) {
    for (const x of [-0.165, 0.165]) parts.push({ g: new SphereGeometry(0.042, 10, 6), c: '#ff9aa8', p: [x, y - 0.05, 0.2], s: [1, 0.62, 0.38] });
  }
  return parts;
}

export function sparkleGeometry() {
  return merge(Array.from({ length: 5 }, (_, i): Part => ({
    g: new OctahedronGeometry(0.055, 0), c: '#ffffff',
    p: [Math.cos(i * 1.257) * 0.52, HEAD_Y + 0.06 + (i % 2) * 0.16, Math.sin(i * 1.257) * 0.52], s: [0.8, 1.3, 0.8],
  })));
}

export const hitGeometry = () => new BoxGeometry(0.95, 2.2, 0.85);
