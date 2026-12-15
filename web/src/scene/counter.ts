import type { SkinId } from '@pun-puan/shared';
import type { BufferGeometry } from 'three';
import { BIN_RISER, COUNTER_BACK_Z, COUNTER_FRONT_Z, COUNTER_HALF_W, COUNTER_TOP } from './layout';
import { box, cyl, merge, mixHex, type Part } from './models';
import { SKIN_SCENE, SKIN_STYLES } from './skins';

const HW = COUNTER_HALF_W;
const FZ = COUNTER_FRONT_Z;
const BZ = COUNTER_BACK_Z;
const TOP_T = 0.06;
const BODY_H = COUNTER_TOP - TOP_T;

export function counterGeometry(skin: SkinId, riser: boolean): BufferGeometry {
  const st = SKIN_STYLES[skin];
  const sc = SKIN_SCENE[skin];
  const depth = FZ - BZ;
  const parts: Part[] = [
    { g: box(2 * HW, BODY_H, depth), c: st.counter, p: [0, BODY_H / 2, (FZ + BZ) / 2] },
    { g: box(2 * HW + 0.12, TOP_T, depth + 0.12), c: sc.counterTop, p: [0, BODY_H + TOP_T / 2, (FZ + BZ) / 2] },
    { g: box(2 * HW - 0.1, 0.1, 0.04), c: sc.counterTrim, p: [0, 0.05, FZ + 0.005] },
  ];
  if (riser) {
    parts.push({ g: box(7.2, BIN_RISER, 0.5), c: mixHex(sc.counterTop, sc.counterTrim, 0.3), p: [0, COUNTER_TOP + BIN_RISER / 2, 0.2] });
  }
  const front = FZ + 0.015;
  switch (skin) {
    case 'cafe':
      for (let x = -HW + 0.45; x < HW; x += 0.6) parts.push({ g: box(0.035, BODY_H - 0.2, 0.03), c: sc.counterTrim, p: [x, BODY_H / 2 + 0.05, front] });
      parts.push({ g: box(2 * HW + 0.12, TOP_T + 0.004, 0.03), c: st.accent, p: [0, BODY_H + TOP_T / 2, FZ + 0.075] });
      break;
    case 'beach':
      for (let i = 0, x = -HW + 0.065; x < HW; i++, x += 0.128) {
        const c = mixHex(st.counter, sc.counterTrim, (i % 3) * 0.18);
        parts.push(
          { g: cyl(0.062, 0.062, BODY_H, 7), c, p: [x, BODY_H / 2, front + 0.02] },
          { g: cyl(0.069, 0.069, 0.035, 7), c: sc.counterTrim, p: [x, 0.3 + (i % 2) * 0.05, front + 0.02] },
          { g: cyl(0.069, 0.069, 0.035, 7), c: sc.counterTrim, p: [x, 0.68 - (i % 2) * 0.04, front + 0.02] },
        );
      }
      for (let k = 0; k < 4; k++) {
        parts.push({ g: box(2 * HW + 0.1, 0.012, 0.012), c: sc.counterTrim, p: [0, COUNTER_TOP + 0.001, BZ + (k + 1) * ((depth + 0.12) / 5) - 0.06] });
      }
      break;
    case 'japan':
      for (let i = 0, y = 0.16; y < BODY_H - 0.05; i++, y += 0.17) {
        parts.push({ g: box(2 * HW - 0.2, 0.13, 0.03), c: i % 2 ? st.counter : mixHex(st.counter, sc.counterTrim, 0.35), p: [0, y, front] });
      }
      for (const x of [-HW + 0.06, HW - 0.06]) parts.push({ g: box(0.14, BODY_H, 0.06), c: sc.counterTrim, p: [x, BODY_H / 2, front] });
      parts.push({ g: box(2 * HW + 0.12, TOP_T + 0.004, 0.03), c: sc.counterTrim, p: [0, BODY_H + TOP_T / 2, FZ + 0.075] });
      break;
    case 'neon':
      parts.push({ g: box(2 * HW - 0.5, BODY_H - 0.36, 0.02), c: sc.counterTrim, p: [0, BODY_H / 2 + 0.06, front] });
      break;
  }
  return merge(parts);
}

export function counterTube(color: 'pink' | 'cyan'): BufferGeometry {
  return color === 'pink'
    ? merge([{ g: box(2 * HW + 0.12, 0.03, 0.03), c: '#ffffff', p: [0, BODY_H + TOP_T / 2, FZ + 0.08] }])
    : merge([{ g: box(2 * HW - 0.1, 0.03, 0.03), c: '#ffffff', p: [0, 0.12, FZ + 0.04] }]);
}
