import type { SkinId } from '@pun-puan/shared';
import { BufferAttribute, CircleGeometry, Color, ExtrudeGeometry, Path, PlaneGeometry, Shape, type BufferGeometry } from 'three';
import { BACK_WALL_Z, DOOR, ROOM_HALF_W, WALL_H, WINDOW } from './layout';
import { box, cone, cyl, disc, ico, merge, mixHex, sphere, torus, type Part, type V3 } from './models';
import { SKIN_SCENE, SKIN_STYLES } from './skins';

const W = ROOM_HALF_W;
const Z = BACK_WALL_Z;
const T = 0.3;
const DL = DOOR.x - DOOR.width / 2;
const DR = DOOR.x + DOOR.width / 2;
const DH = DOOR.height;
const WL = WINDOW.x - WINDOW.width / 2;
const WR = WINDOW.x + WINDOW.width / 2;
const WB = WINDOW.bottom;
const WT = WINDOW.top;
export const RAIL = 1.15;
const FRONT = 4.6;

const hash = (a: number, b: number) => {
  const h = Math.sin(a * 91.7 + b * 47.3) * 24634.6345;
  return h - Math.floor(h);
};

export function floorGeometry(skin: SkinId): BufferGeometry {
  const st = SKIN_STYLES[skin];
  const sc = SKIN_SCENE[skin];
  const depth = FRONT - Z;
  const base: Part = { g: box(2 * W, 0.02, depth), c: sc.grout, p: [0, -0.011, (FRONT + Z) / 2] };
  if (skin === 'beach') {
    return merge([{
      g: new PlaneGeometry(2 * W, depth, 40, 26), r: [-Math.PI / 2, 0, 0], p: [0, 0, (FRONT + Z) / 2],
      c: (x, y) => mixHex(st.floor, sc.floor2, hash(Math.round(x * 3), Math.round(y * 3)) * 0.9),
    }]);
  }
  if (skin === 'japan') {
    const parts: Part[] = [base];
    const pw = 0.46;
    for (let row = 0, z = Z; z < FRONT; row++, z += pw) {
      for (let x = -W - (row % 3) * 0.7; x < W; ) {
        const len = 1.6 + hash(row, x) * 1.6;
        const x1 = Math.min(W, x + len);
        if (x1 - Math.max(-W, x) > 0.05) {
          const cx = (Math.max(-W, x) + x1) / 2;
          parts.push({
            g: box(x1 - Math.max(-W, x) - 0.025, 0.02, pw - 0.025), p: [cx, 0, z + pw / 2],
            c: mixHex(st.floor, sc.floor2, hash(row * 3.1, x)),
          });
        }
        x += len;
      }
    }
    return merge(parts);
  }
  const size = skin === 'neon' ? 1.2 : 0.95;
  const gap = skin === 'neon' ? 0.05 : 0.035;
  const parts: Part[] = [base];
  for (let i = 0, x = -W; x < W; i++, x += size) {
    for (let j = 0, z = Z; z < FRONT; j++, z += size) {
      const w = Math.min(size, W - x);
      parts.push({
        g: new PlaneGeometry(w - gap, size - gap), r: [-Math.PI / 2, 0, 0], p: [x + w / 2, 0.001, z + size / 2],
        c: (i + j) % 2 === 0 ? st.floor : sc.floor2,
      });
    }
  }
  return merge(parts);
}

export function neonGridGeometry(): BufferGeometry {
  const parts: Part[] = [];
  for (let x = -W + 1.2; x < W; x += 2.4) parts.push({ g: box(0.025, 0.004, FRONT - Z), c: '#2de2e6', p: [x, 0.004, (FRONT + Z) / 2] });
  for (let z = Z + 1.2; z < FRONT; z += 2.4) parts.push({ g: box(2 * W, 0.004, 0.025), c: '#ff3cac', p: [0, 0.004, z] });
  return merge(parts);
}

function backWall(): ExtrudeGeometry {
  const s = new Shape();
  s.moveTo(-W, 0);
  s.lineTo(DL, 0);
  s.lineTo(DL, DH);
  s.lineTo(DR, DH);
  s.lineTo(DR, 0);
  s.lineTo(W, 0);
  s.lineTo(W, WALL_H);
  s.lineTo(-W, WALL_H);
  s.lineTo(-W, 0);
  const hole = new Path();
  hole.moveTo(WL, WB);
  hole.lineTo(WR, WB);
  hole.lineTo(WR, WT);
  hole.lineTo(WL, WT);
  hole.lineTo(WL, WB);
  s.holes.push(hole);
  return new ExtrudeGeometry(s, { depth: T, bevelEnabled: false });
}

const band = (x0: number, x1: number, y0: number, y1: number, d: number, c: string, z = Z): Part =>
  ({ g: box(x1 - x0, y1 - y0, d), c, p: [(x0 + x1) / 2, (y0 + y1) / 2, z + d / 2] });

export function architectureGeometry(skin: SkinId): BufferGeometry {
  const st = SKIN_STYLES[skin];
  const sc = SKIN_SCENE[skin];
  const frame = skin === 'japan' ? sc.trim : sc.door;
  const sideDepth = FRONT - Z + T;
  const sideZ = (FRONT + Z - T) / 2;
  const parts: Part[] = [
    { g: backWall(), c: st.wall, p: [0, 0, Z - T] },
    { g: box(T, WALL_H, sideDepth), c: st.wall, p: [-W - T / 2, WALL_H / 2, sideZ] },
    { g: box(T, WALL_H, sideDepth), c: st.wall, p: [W + T / 2, WALL_H / 2, sideZ] },
    band(-W, DL - 0.12, 0, RAIL, 0.04, sc.wall2),
    band(DR + 0.12, W, 0, RAIL, 0.04, sc.wall2),
    band(-W, DL - 0.12, RAIL - 0.02, RAIL + 0.06, 0.08, sc.trim),
    band(DR + 0.12, W, RAIL - 0.02, RAIL + 0.06, 0.08, sc.trim),
    band(-W, DL - 0.12, 0, 0.14, 0.07, sc.trim),
    band(DR + 0.12, W, 0, 0.14, 0.07, sc.trim),
    ...[-1, 1].flatMap((side): Part[] => [
      { g: box(0.04, RAIL, sideDepth - T), c: sc.wall2, p: [side * (W - 0.02), RAIL / 2, sideZ + T / 2] },
      { g: box(0.08, 0.08, sideDepth - T), c: sc.trim, p: [side * (W - 0.04), RAIL + 0.02, sideZ + T / 2] },
    ]),
    band(WL - 0.12, WL, WB - 0.05, WT + 0.05, 0.42, sc.trim, Z - 0.34),
    band(WR, WR + 0.12, WB - 0.05, WT + 0.05, 0.42, sc.trim, Z - 0.34),
    band(WL - 0.12, WR + 0.12, WT, WT + 0.13, 0.42, sc.trim, Z - 0.34),
    band(WL - 0.12, WR + 0.12, WB - 0.12, WB, 0.42, sc.trim, Z - 0.34),
    band(WINDOW.x - 0.035, WINDOW.x + 0.035, WB, WT, 0.07, sc.trim, Z - 0.18),
    band(WL, WR, (WB + WT) / 2 - 0.03, (WB + WT) / 2 + 0.03, 0.07, sc.trim, Z - 0.18),
    band(WL - 0.22, WR + 0.22, WB - 0.16, WB - 0.06, 0.34, sc.trim, Z - 0.02),
    band(DL - 0.13, DL, 0, DH + 0.15, 0.44, frame, Z - 0.36),
    band(DR, DR + 0.13, 0, DH + 0.15, 0.44, frame, Z - 0.36),
    band(DL - 0.13, DR + 0.13, DH, DH + 0.15, 0.44, frame, Z - 0.36),
  ];
  const swing = 2.25;
  const leafW = DOOR.width - 0.06;
  const dir: V3 = [Math.cos(swing), 0, -Math.sin(swing)];
  const hinge: V3 = [DL + 0.02, 0, Z - T - 0.04];
  const at = (u: number, y: number, n = 0): V3 => [hinge[0] + dir[0] * u + dir[2] * n, y, hinge[2] + dir[2] * u - dir[0] * n];
  parts.push(
    { g: box(leafW, DH - 0.08, 0.06), c: sc.door, p: at(leafW / 2, (DH - 0.08) / 2), r: [0, swing, 0] },
    { g: box(leafW * 0.62, DH * 0.42, 0.07), c: '#d8f1ff', p: at(leafW / 2, DH * 0.62), r: [0, swing, 0] },
    { g: box(0.05, 0.3, 0.1), c: '#c9a26b', p: at(leafW - 0.16, 1.05, -0.03), r: [0, swing, 0] },
  );
  return merge(parts);
}

export function backdropGeometry(skin: SkinId): BufferGeometry {
  const sc = SKIN_SCENE[skin];
  const horizon = 1.7;
  const sea = skin === 'beach';
  const g = new PlaneGeometry(40, 13, 1, 26);
  g.translate(0, 5.5, -11.5);
  const pos = g.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (sea && y < horizon) c.set(mixHex('#1aa9b8', '#7fd9e0', (y + 1) / (horizon + 1)));
    else c.set(mixHex(sc.outsideBottom, sc.outsideTop, (y - horizon) / 6));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  return g;
}

function tree(x: number, z: number, h: number, leaf: string): Part[] {
  return [
    { g: cyl(0.09, 0.13, h * 0.55, 6), c: '#8a5a3b', p: [x, h * 0.275, z] },
    { g: ico(h * 0.32, 1), c: leaf, p: [x, h * 0.72, z], s: [1, 0.9, 1] },
    { g: ico(h * 0.22, 1), c: mixHex(leaf, '#ffffff', 0.15), p: [x + h * 0.18, h * 0.86, z + 0.1] },
  ];
}

function windows(x0: number, x1: number, y0: number, y1: number, z: number, lit: (i: number) => string, step = 0.8): Part[] {
  const parts: Part[] = [];
  let i = 0;
  for (let y = y0; y < y1; y += step) {
    for (let x = x0; x < x1; x += step * 0.9) parts.push({ g: box(step * 0.42, step * 0.5, 0.04), c: lit(i++), p: [x, y, z] });
  }
  return parts;
}

export function outsideGeometry(skin: SkinId): BufferGeometry {
  const sc = SKIN_SCENE[skin];
  const parts: Part[] = [{ g: box(40, 0.02, 7), c: sc.outsideGround, p: [0, -0.012, Z - T - 3.5] }];
  switch (skin) {
    case 'cafe':
      parts.push(
        { g: box(40, 0.03, 1.6), c: '#d9d2c6', p: [0, 0.005, Z - T - 0.8] },
        { g: box(7.5, 5, 1), c: '#ffc9b5', p: [4.2, 2.5, -10] },
        { g: box(7.5, 0.25, 1.15), c: '#fff4e6', p: [4.2, 5, -10] },
        ...windows(1.2, 7.6, 1.2, 4.6, -9.47, () => '#cfeeff', 1.0),
        { g: box(6.5, 4.4, 1), c: '#bfe8d6', p: [-5.8, 2.2, -10.2] },
        ...windows(-8.6, -2.8, 1.2, 4.2, -9.67, () => '#e6f7ff', 1.0),
        ...tree(1.9, -7.2, 2.6, '#7cc46a'),
        ...tree(-3.2, -7.6, 2.9, '#6db35e'),
        ...[-6.8, -5.6, 5.6, 6.8].map((x): Part => ({ g: ico(0.45, 1), c: '#7cc46a', p: [x, 0.35, -6.4], s: [1.3, 0.8, 1] })),
      );
      break;
    case 'beach':
      parts.push(
        { g: box(40, 0.02, 5.2), c: '#27bfc0', p: [0, 0.02, -9.1] },
        { g: box(40, 0.025, 0.25), c: '#f4fbff', p: [0, 0.03, -6.55] },
        { g: cyl(0.1, 0.14, 2.3, 6), c: '#9a6a3f', p: [4.4, 1.15, -6.9], r: [0, 0, -0.12] },
        ...Array.from({ length: 6 }, (_, i): Part => ({
          g: cone(0.16, 1.3, 3), c: i % 2 ? '#4caf50' : '#69c25a', s: [1, 1, 0.3],
          p: [4.55, 2.35, -6.9], r: [1.1, (i / 6) * Math.PI * 2, 0], o: 'YXZ',
        })),
        { g: cone(0.42, 0.9, 3), c: '#ffffff', p: [1.6, 0.55, -10.2], s: [1, 1, 0.12] },
        { g: box(0.9, 0.12, 0.3), c: '#ff7a5c', p: [1.6, 0.08, -10.2] },
      );
      break;
    case 'japan':
      for (let i = 0; i < 18; i++) {
        const x = -9 + i * 1.05 + (hash(i, 2) - 0.5) * 0.5;
        const z = -6.6 - hash(i, 5) * 3;
        const h = 6.5;
        parts.push({ g: cyl(0.065, 0.075, h, 7), c: i % 3 ? '#7fb24a' : '#6aa03d', p: [x, h / 2, z] });
        for (let y = 0.7; y < h; y += 0.75) parts.push({ g: cyl(0.08, 0.08, 0.04, 7), c: '#5b8a32', p: [x, y, z] });
      }
      parts.push(
        { g: box(40, 0.03, 1.4), c: '#e8e3d6', p: [0, 0.005, Z - T - 0.7] },
        { g: cyl(0.12, 0.16, 0.7, 6), c: '#a9a59b', p: [-5.4, 0.35, -6.9] },
        { g: box(0.42, 0.3, 0.42), c: '#bdb8ad', p: [-5.4, 0.85, -6.9] },
        { g: cone(0.42, 0.3, 4), c: '#a9a59b', p: [-5.4, 1.15, -6.9], r: [0, Math.PI / 4, 0] },
      );
      break;
    case 'neon': {
      const towers: [number, number, number][] = [[-8, 4.6, 1.6], [-5.6, 6.2, 1.9], [-3.1, 3.8, 1.5], [-0.6, 5.4, 2], [2, 4.2, 1.6], [4.4, 6.6, 2.1], [7, 4.9, 1.8]];
      const tones = ['#ffd66b', '#2de2e6', '#ff3cac', '#5a4a99'];
      towers.forEach(([x, h, w], k) => {
        parts.push({ g: box(w, h, 1.2), c: k % 2 ? '#2a2350' : '#211b40', p: [x, h / 2, -10.2] });
        parts.push(...windows(x - w / 2 + 0.25, x + w / 2 - 0.2, 0.6, h - 0.4, -9.58, (i) => tones[(i * 7 + k * 3) % 4]!, 0.55));
      });
      parts.push({ g: box(40, 0.03, 0.08), c: '#2de2e6', p: [0, 0.02, Z - T - 1.6] });
      break;
    }
  }
  return merge(parts);
}

export function skyDisc(skin: SkinId): { make: () => BufferGeometry; color: string } | null {
  if (skin === 'beach') return { make: () => new CircleGeometry(0.55, 24).translate(2.8, 2.6, -11.4), color: '#fff3c4' };
  if (skin === 'neon') return { make: () => new CircleGeometry(0.42, 24).translate(3.4, 2.9, -11.4), color: '#f3edff' };
  if (skin === 'cafe') return { make: () => new CircleGeometry(0.4, 20).translate(-4.9, 3.0, -11.4), color: '#fff8dc' };
  return null;
}

export function propsGeometry(skin: SkinId, detail: boolean): BufferGeometry | null {
  const st = SKIN_STYLES[skin];
  const sc = SKIN_SCENE[skin];
  const parts: Part[] = [];
  switch (skin) {
    case 'cafe': {
      const n = 7;
      const w = (WR - WL + 0.4) / n;
      parts.push({ g: box(WR - WL + 0.5, 0.08, 0.1), c: sc.trim, p: [WINDOW.x, WT + 0.45, Z + 0.24] });
      for (let i = 0; i < n; i++) {
        const x = WL - 0.2 + w * (i + 0.5);
        const c = i % 2 === 0 ? st.accent : '#fff3e6';
        parts.push(
          { g: box(w, 0.32, 0.03), c, p: [x, WT + 0.27, Z + 0.21], r: [0.12, 0, 0] },
          { g: new CircleGeometry(w / 2, 10, Math.PI, Math.PI), c, p: [x, WT + 0.11, Z + 0.235], r: [0.12, 0, 0] },
        );
      }
      parts.push(
        { g: box(1.7, 0.07, 0.32), c: sc.trim, p: [6.2, 2.5, Z + 0.16] },
        { g: box(0.05, 0.22, 0.24), c: sc.trim, p: [5.55, 2.36, Z + 0.12] },
        { g: box(0.05, 0.22, 0.24), c: sc.trim, p: [6.85, 2.36, Z + 0.12] },
        ...['#ffb627', '#3ddc97', '#5b5fef'].flatMap((c, i): Part[] => [
          { g: cyl(0.1, 0.09, 0.2, 10), c, p: [5.65 + i * 0.32, 2.64, Z + 0.17] },
          ...(detail ? [{ g: torus(0.055, 0.016, 5, 10), c, p: [5.76 + i * 0.32, 2.64, Z + 0.17] as V3 }] : []),
        ]),
        { g: cyl(0.1, 0.1, 0.32, 10), c: '#e8f6ff', p: [6.68, 2.7, Z + 0.17] },
        ...(detail ? [0, 1, 2].map((i): Part => ({ g: cyl(0.012, 0.012, 0.36, 5), c: ['#ff5d73', '#3ddc97', '#ffb627'][i]!, p: [6.64 + i * 0.04, 2.86, Z + 0.17], r: [0, 0, (i - 1) * 0.18] })) : []),
      );
      const flags = ['#ff5d73', '#ffb627', '#3ddc97', '#5b5fef', '#ff8fa3'];
      parts.push({ g: box(5.6, 0.018, 0.018), c: '#fff6ea', p: [-0.95, 4.02, Z + 0.1], r: [0, 0, 0] });
      for (let i = 0; i < 11; i++) {
        parts.push({ g: cone(0.15, 0.34, 3), c: flags[i % 5]!, p: [-3.6 + i * 0.52, 3.84, Z + 0.1], r: [Math.PI, 0, 0], s: [1, 1, 0.2] });
      }
      break;
    }
    case 'beach': {
      parts.push(
        { g: cyl(0.04, 0.04, 2.7, 6), c: '#f4f1ea', p: [6.45, 1.35, -3.9], r: [0, 0, 0.08] },
        {
          g: cone(1.25, 0.5, 12), face: true, p: [6.35, 2.75, -3.9], r: [0, 0, 0.08],
          c: (x, _y, z) => (Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 12) % 2 === 0 ? st.accent : '#fffaf0'),
        },
        { g: sphere(0.06, 6, 4), c: st.accent, p: [6.33, 3.02, -3.9] },
        { g: sphere(1, 16, 10), c: sc.accent2, s: [0.3, 1.2, 0.05], p: [5.0, 1.25, Z + 0.25], r: [-0.12, 0, 0.12] },
        { g: box(0.05, 2.2, 0.07), c: '#ffffff', p: [5.0, 1.25, Z + 0.25], r: [-0.12, 0, 0.12] },
        {
          g: torus(0.3, 0.09, 8, 24), face: true, p: [-6.25, 3.05, Z + 0.1],
          c: (x, y) => (Math.floor(((Math.atan2(y, x) + Math.PI) / (Math.PI * 2)) * 8) % 2 === 0 ? '#ff5a4f' : '#ffffff'),
        },
      );
      break;
    }
    case 'japan': {
      for (const x of [-W + 0.1, DR + 0.48, WL - 0.3, WR + 0.3, W - 0.1]) parts.push(band(x - 0.08, x + 0.08, 0, WALL_H, 0.1, sc.trim));
      parts.push(band(-W, W, 3.95, 4.12, 0.12, sc.trim));
      parts.push({ g: cyl(0.025, 0.025, DOOR.width + 0.3, 6), c: sc.trim, p: [DOOR.x, DH - 0.04, Z + 0.12], r: [0, 0, Math.PI / 2] });
      for (let i = -1; i <= 1; i++) {
        parts.push({ g: box(0.42, 1.0, 0.02), c: sc.door, p: [DOOR.x + i * 0.44, DH - 0.56, Z + 0.13] });
      }
      parts.push({ g: disc(0.14, 18), c: '#f4efe4', p: [DOOR.x, DH - 0.55, Z + 0.142] });
      break;
    }
    case 'neon':
      return null;
  }
  return parts.length ? merge(parts) : null;
}

export function lanternGeometry(): BufferGeometry {
  const parts: Part[] = [];
  for (const [x, y] of [[-6.35, 3.25], [1.45, 3.3], [5.15, 3.3]] as const) {
    parts.push(
      { g: sphere(0.26, 12, 10), s: [1, 1.3, 1], p: [x, y, Z + 0.55], c: (_x, yy) => (Math.round(yy * 22) % 2 === 0 ? '#e8473a' : '#cf3326') },
      { g: cyl(0.14, 0.14, 0.07, 10), c: '#2b2d42', p: [x, y + 0.34, Z + 0.55] },
      { g: cyl(0.14, 0.14, 0.07, 10), c: '#2b2d42', p: [x, y - 0.34, Z + 0.55] },
      { g: cyl(0.008, 0.008, WALL_H - y, 4), c: '#2b2d42', p: [x, (WALL_H + y) / 2 + 0.2, Z + 0.55] },
    );
  }
  return merge(parts);
}

export function neonStrip(color: 'pink' | 'cyan'): BufferGeometry {
  const tube = (x0: number, x1: number, y: number, z = Z + 0.09): Part => ({ g: box(x1 - x0, 0.035, 0.035), c: '#ffffff', p: [(x0 + x1) / 2, y, z] });
  const post = (x: number, y0: number, y1: number, z = Z + 0.09): Part => ({ g: box(0.035, y1 - y0, 0.035), c: '#ffffff', p: [x, (y0 + y1) / 2, z] });
  if (color === 'pink') {
    return merge([
      tube(-W, DL - 0.14, RAIL + 0.1), tube(DR + 0.14, W, RAIL + 0.1),
      tube(WL - 0.16, WR + 0.16, WT + 0.17), tube(WL - 0.16, WR + 0.16, WB - 0.2), post(WL - 0.16, WB - 0.2, WT + 0.17), post(WR + 0.16, WB - 0.2, WT + 0.17),
      { g: box(0.035, 0.035, FRONT - Z), c: '#ffffff', p: [-W + 0.08, RAIL + 0.1, (FRONT + Z) / 2] },
      { g: box(0.035, 0.035, FRONT - Z), c: '#ffffff', p: [W - 0.08, RAIL + 0.1, (FRONT + Z) / 2] },
    ]);
  }
  return merge([
    tube(-W, DL - 0.14, 0.18), tube(DR + 0.14, W, 0.18),
    post(DL - 0.18, 0, DH + 0.2), post(DR + 0.18, 0, DH + 0.2), tube(DL - 0.18, DR + 0.18, DH + 0.2),
    tube(-W, W, 4.05),
  ]);
}
