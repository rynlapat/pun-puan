import { ingredient, type IngredientId } from '@pun-puan/shared';
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Euler,
  ExtrudeGeometry, IcosahedronGeometry, Matrix4, Quaternion, Shape, SphereGeometry, TorusGeometry, Vector3,
  type EulerOrder,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp01 } from './anim';

export type V3 = readonly [number, number, number];
type ColorFn = (x: number, y: number, z: number) => string;

export interface Part {
  g: BufferGeometry;
  c: string | ColorFn;
  face?: boolean;
  baked?: boolean;
  p?: V3;
  r?: V3;
  o?: EulerOrder;
  q?: Quaternion;
  s?: V3 | number;
}

const tmpCol = new Color();
const tmpA = new Color();
const tmpB = new Color();

export function mixHex(a: string, b: string, t: number): string {
  tmpA.set(a);
  tmpB.set(b);
  return `#${tmpA.lerp(tmpB, clamp01(t)).getHexString()}`;
}

export function partMatrix(part: Pick<Part, 'p' | 'r' | 'o' | 'q' | 's'>): Matrix4 {
  const q = part.q ?? new Quaternion().setFromEuler(new Euler(...(part.r ?? [0, 0, 0]), part.o ?? 'XYZ'));
  const s = part.s === undefined ? [1, 1, 1] : typeof part.s === 'number' ? [part.s, part.s, part.s] : part.s;
  return new Matrix4().compose(new Vector3(...(part.p ?? [0, 0, 0])), q, new Vector3(s[0], s[1], s[2]));
}

function prepare(part: Part): BufferGeometry {
  if (part.baked) return part.g;
  const src = part.g;
  const g = src.index ? src.toNonIndexed() : src.clone();
  src.dispose();
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  }
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  const pos = g.getAttribute('position');
  const n = pos.count;
  const colors = new Float32Array(n * 3);
  const put = (i: number) => {
    colors[i * 3] = tmpCol.r;
    colors[i * 3 + 1] = tmpCol.g;
    colors[i * 3 + 2] = tmpCol.b;
  };
  const fn = part.c;
  if (typeof fn === 'string') {
    tmpCol.set(fn);
    for (let i = 0; i < n; i++) put(i);
  } else if (part.face) {
    for (let i = 0; i + 2 < n; i += 3) {
      const cx = (pos.getX(i) + pos.getX(i + 1) + pos.getX(i + 2)) / 3;
      const cy = (pos.getY(i) + pos.getY(i + 1) + pos.getY(i + 2)) / 3;
      const cz = (pos.getZ(i) + pos.getZ(i + 1) + pos.getZ(i + 2)) / 3;
      tmpCol.set(fn(cx, cy, cz));
      put(i);
      put(i + 1);
      put(i + 2);
    }
  } else {
    for (let i = 0; i < n; i++) {
      tmpCol.set(fn(pos.getX(i), pos.getY(i), pos.getZ(i)));
      put(i);
    }
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  g.applyMatrix4(partMatrix(part));
  return g;
}

export function merge(parts: readonly Part[]): BufferGeometry {
  const list = parts.map(prepare);
  if (list.length === 1) {
    list[0]!.computeBoundingSphere();
    return list[0]!;
  }
  const out = mergeGeometries(list, false);
  for (const g of list) g.dispose();
  if (!out) throw new Error('merge failed');
  out.computeBoundingSphere();
  return out;
}

export function place(parts: readonly Part[], at: V3, yaw = 0, scale: number | V3 = 1, pitch = 0): Part[] {
  const m = partMatrix({ p: at, r: [pitch, yaw, 0], o: 'YXZ', s: scale });
  return parts.map((part) => ({ g: prepare(part).applyMatrix4(m), c: '#ffffff', baked: true }));
}

export const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
export const cyl = (rt: number, rb: number, h: number, seg = 10, open = false, thetaStart = 0) =>
  new CylinderGeometry(rt, rb, h, seg, 1, open, thetaStart);
export const cone = (r: number, h: number, seg = 8) => new ConeGeometry(r, h, seg);
export const ico = (r: number, detail = 1) => new IcosahedronGeometry(r, detail);
export const sphere = (r: number, w = 10, h = 8, thetaStart = 0, thetaLength = Math.PI) =>
  new SphereGeometry(r, w, h, 0, Math.PI * 2, thetaStart, thetaLength);
export const torus = (r: number, tube: number, rs = 6, ts = 12, arc = Math.PI * 2) => new TorusGeometry(r, tube, rs, ts, arc);
export const disc = (r: number, seg = 12) => new CircleGeometry(r, seg);
const UP = new Vector3(0, 1, 0);
export const aim = (dir: V3) => new Quaternion().setFromUnitVectors(UP, new Vector3(...dir).normalize());

function sector(r0: number, r1: number, a0: number, a1: number, depth: number): ExtrudeGeometry {
  const s = new Shape();
  if (r0 <= 0) {
    s.moveTo(0, 0);
    s.absarc(0, 0, r1, a0, a1, false);
    s.lineTo(0, 0);
  } else {
    s.absarc(0, 0, r1, a0, a1, false);
    s.absarc(0, 0, r0, a1, a0, true);
  }
  return new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 });
}

export function star(outer: number, inner: number, depth: number): ExtrudeGeometry {
  const s = new Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outer : inner;
    if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  return new ExtrudeGeometry(s, { depth, bevelEnabled: false });
}

const hash = (x: number, y: number, z: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
};

function wrinkle<T extends BufferGeometry>(g: T, amount: number): T {
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const k = 1 + (hash(x, y, z) - 0.5) * amount;
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

const C = (id: IngredientId) => ingredient(id).color;

function leafRing(count: number, y: number, radius: number, len: number, color: string, droop = 0.35): Part[] {
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + 0.3;
    return {
      g: cone(len * 0.32, len, 3), c: color, s: [1, 1, 0.35] as V3,
      p: [Math.cos(a) * radius, y, Math.sin(a) * radius] as V3, r: [0, -a, -Math.PI / 2 - droop] as V3,
    };
  });
}

export function pieceParts(id: IngredientId, detail: boolean): Part[] {
  switch (id) {
    case 'banana': {
      const arc = 2.2;
      return [
        { g: torus(0.12, 0.042, 6, 12, arc), c: C('banana'), r: [-Math.PI / 2, 0, Math.PI / 2 - arc / 2], p: [0, 0.042, 0.095] },
        { g: cone(0.02, 0.05, 5), c: '#8a7a3a', p: [0.11, 0.05, 0.035], r: [0, 0, -1.2] },
        { g: sphere(0.022, 6, 4), c: '#5e4424', p: [-0.108, 0.042, 0.04] },
      ];
    }
    case 'strawberry':
      return [
        { g: cone(0.085, 0.17, 8), c: C('strawberry'), r: [Math.PI, 0, 0], p: [0, 0.095, 0] },
        ...(detail ? leafRing(5, 0.18, 0.035, 0.08, '#3f9b4f', 0.25) : []),
        { g: cyl(0.007, 0.01, 0.045, 5), c: '#2f7a3c', p: [0, 0.2, 0] },
      ];
    case 'mango':
      return [
        { g: ico(0.1, 1), c: (x, y) => mixHex(C('mango'), '#e85f38', (x + y + 0.04) / 0.16), s: [1.25, 0.85, 0.95], p: [0, 0.085, 0] },
        { g: cyl(0.008, 0.009, 0.035, 5), c: '#6b4a2b', p: [-0.1, 0.15, 0], r: [0, 0, 0.6] },
        ...(detail ? [{ g: cone(0.022, 0.08, 3), c: '#4e9f3d', s: [1, 1, 0.3] as V3, p: [-0.075, 0.17, 0.01] as V3, r: [0, 0, -1.1] as V3 }] : []),
      ];
    case 'milk': {
      const r = 0.0693;
      return [
        { g: box(0.12, 0.15, 0.12), c: C('milk'), p: [0, 0.075, 0] },
        { g: box(0.124, 0.05, 0.124), c: '#4a86e8', p: [0, 0.085, 0] },
        { g: cyl(r, r, 0.12, 3, false, Math.PI / 2), c: C('milk'), s: [0.55, 1, 1], r: [0, 0, Math.PI / 2], p: [0, 0.15 + r * 0.55 * 0.5, 0] },
        { g: box(0.124, 0.018, 0.008), c: '#e8e2d6', p: [0, 0.2, 0] },
      ];
    }
    case 'ice':
      return [];
    case 'blueberry': {
      const shades = [C('blueberry'), '#3d4fc2', '#5b6ce0', '#4656c9'];
      const at: V3[] = [[-0.045, 0.044, 0.02], [0.045, 0.044, -0.005], [0, 0.044, 0.06], [0.005, 0.11, 0.02]];
      return at.flatMap((p, i) => [
        { g: ico(0.046, 1), c: shades[i]!, p },
        ...(detail ? [{ g: cone(0.016, 0.012, 5), c: '#252a63', p: [p[0], p[1] + 0.043, p[2]] as V3 }] : []),
      ]);
    }
    case 'watermelon': {
      const a0 = Math.PI / 2 - 0.58;
      const a1 = Math.PI / 2 + 0.58;
      const lay = { r: [-Math.PI / 2, 0, 0] as V3, p: [0, 0, 0.09] as V3 };
      return [
        { g: sector(0, 0.13, a0, a1, 0.05), c: C('watermelon'), ...lay },
        { g: sector(0.13, 0.142, a0, a1, 0.05), c: '#f3f0cf', ...lay },
        { g: sector(0.142, 0.165, a0, a1, 0.056), c: '#2e8b57', ...lay },
        ...(detail
          ? [[-0.025, -0.07], [0.022, -0.075], [0, -0.04]].map(([x, z]) => ({
            g: box(0.01, 0.006, 0.016), c: '#2b2d42', p: [x!, 0.052, z! + 0.09] as V3,
          }))
          : []),
      ];
    }
    case 'pineapple': {
      const blades = detail ? 7 : 4;
      return [
        {
          g: ico(0.085, 1), face: true, s: [1, 1.35, 1], p: [0, 0.115, 0],
          c: (x, y, z) => (Math.floor((x + z) * 34) + Math.floor(y * 34)) % 2 === 0 ? C('pineapple') : '#d79a28',
        },
        ...Array.from({ length: blades }, (_, i): Part => ({
          g: cone(0.024, 0.14, 3), c: i % 2 ? '#3f8a35' : '#5aab45', s: [1, 1, 0.4],
          p: [0, 0.27, 0], r: [0.42 + (i % 2) * 0.2, (i / blades) * Math.PI * 2, 0], o: 'YXZ',
        })),
      ];
    }
    case 'kiwi':
      return [
        { g: sphere(0.075, 10, 5, Math.PI / 2, Math.PI / 2), c: '#8b6b43', p: [0, 0.075, 0] },
        {
          g: disc(0.074, 12), r: [-Math.PI / 2, 0, 0], p: [0, 0.0755, 0],
          c: (x, y) => (Math.hypot(x, y) < 0.02 ? '#f3f0c9' : C('kiwi')),
        },
        ...(detail
          ? Array.from({ length: 8 }, (_, i): Part => {
            const a = (i / 8) * Math.PI * 2;
            return { g: box(0.009, 0.004, 0.016), c: '#2b2d42', p: [Math.cos(a) * 0.033, 0.077, Math.sin(a) * 0.033], r: [0, -a, 0] };
          })
          : []),
      ];
    case 'coconut': {
      const cut = 0.62;
      const rr = 0.095;
      return [
        { g: sphere(rr, 10, 7, cut, Math.PI - cut), face: true, c: (x, y, z) => (hash(x, y, z) > 0.5 ? '#6b4a2b' : '#5a3c22'), p: [0, 0.09, 0] },
        { g: disc(rr * Math.sin(cut), 10), c: C('coconut'), r: [-Math.PI / 2, 0, 0], p: [0, 0.09 + rr * Math.cos(cut) - 0.004, 0] },
        ...(detail ? [{ g: cyl(0.007, 0.007, 0.13, 6), c: '#ff5d73', p: [0.012, 0.21, 0.005] as V3, r: [0, 0, -0.25] as V3 }] : []),
      ];
    }
    case 'yogurt':
      return [
        { g: cyl(0.07, 0.056, 0.115, 12), c: C('yogurt'), p: [0, 0.0575, 0] },
        { g: cyl(0.0665, 0.0605, 0.042, 12), c: '#ff8fb1', p: [0, 0.06, 0] },
        { g: cyl(0.075, 0.075, 0.01, 12), c: '#f3c6d6', p: [0, 0.12, 0] },
      ];
    case 'avocado':
      return [
        { g: sphere(0.08, 10, 5, Math.PI / 2, Math.PI / 2), c: '#3f6b2a', s: [0.8, 0.6, 1.1], p: [0, 0.048, 0] },
        {
          g: disc(0.08, 12), s: [0.8, 1.1, 1], r: [-Math.PI / 2, 0, 0], p: [0, 0.0485, 0],
          c: (x, y) => mixHex('#e8f0a6', C('avocado'), Math.hypot(x / 0.8, y / 1.1) / 0.08),
        },
        { g: sphere(0.031, 8, 6), c: '#8b5a2b', p: [0, 0.05, 0.012] },
      ];
    case 'dragonfruit': {
      const n = detail ? 9 : 5;
      const scales = Array.from({ length: n }, (_, i): Part => {
        const a = (i / n) * Math.PI * 2;
        const ring = i % 2 === 0 ? 0.55 : 1.05;
        const dir: V3 = [Math.cos(a) * Math.sin(ring), Math.cos(ring) + 0.35, Math.sin(a) * Math.sin(ring)];
        return {
          g: cone(0.03, 0.08, 4), q: aim(dir), c: (_x, y) => (y > 0.012 ? '#8fc93a' : C('dragonfruit')),
          p: [Math.cos(a) * Math.sin(ring) * 0.08, 0.1 + Math.cos(ring) * 0.1, Math.sin(a) * Math.sin(ring) * 0.08],
        };
      });
      return [
        { g: ico(0.085, 1), c: C('dragonfruit'), s: [0.95, 1.2, 0.95], p: [0, 0.1, 0] },
        ...scales,
        { g: cone(0.03, 0.06, 4), c: '#8fc93a', p: [0, 0.215, 0] },
      ];
    }
    case 'passionfruit':
      return [
        { g: wrinkle(ico(0.08, 1), 0.12), face: true, c: (x, y, z) => (hash(x, y, z) > 0.45 ? C('passionfruit') : '#6a3bb0'), p: [0, 0.08, 0] },
        { g: cyl(0.006, 0.008, 0.035, 5), c: '#6b7a3a', p: [0, 0.17, 0] },
      ];
    case 'honey':
      return [
        { g: cyl(0.07, 0.072, 0.11, 12), c: C('honey'), p: [0, 0.055, 0] },
        { g: cyl(0.0725, 0.0725, 0.04, 12), c: '#fff0c4', p: [0, 0.05, 0] },
        { g: cyl(0.074, 0.074, 0.03, 12), c: '#8a5a2b', p: [0, 0.125, 0] },
        ...(detail ? [{ g: cyl(0.09, 0.094, 0.014, 12), c: (x: number, _y: number, z: number) => (Math.floor(x * 60) + Math.floor(z * 60)) % 2 === 0 ? '#e84a4a' : '#fff4ec', face: true, p: [0, 0.145, 0] as V3 }] : []),
      ];
  }
}

export function iceParts(color = C('ice')): Part[] {
  return [
    { g: box(0.085, 0.085, 0.085), c: color, p: [-0.03, 0.043, 0.01], r: [0, 0.5, 0] },
    { g: box(0.075, 0.075, 0.075), c: color, p: [0.05, 0.038, -0.02], r: [0, -0.3, 0] },
    { g: box(0.07, 0.07, 0.07), c: color, p: [0.005, 0.11, 0], r: [0.5, 0.3, 0.4] },
  ];
}

export function pieceGeometry(id: IngredientId, detail: boolean): BufferGeometry {
  return merge(id === 'ice' ? iceParts('#dff3ff') : pieceParts(id, detail));
}

const PILE: { at: V3; yaw: number; s: number }[] = [
  { at: [-0.18, 0.04, 0.05], yaw: 0.5, s: 1.0 },
  { at: [0.18, 0.04, 0.04], yaw: -0.8, s: 0.96 },
  { at: [0.0, 0.05, -0.08], yaw: 2.1, s: 1.04 },
];

export function crateParts(tray: string, tab: string): Part[] {
  const w = 0.74;
  const d = 0.44;
  const t = 0.035;
  return [
    { g: box(w, 0.04, d), c: tray, p: [0, 0.02, 0] },
    { g: box(w, 0.12, t), c: tray, p: [0, 0.06, d / 2 - t / 2] },
    { g: box(w, 0.12, t), c: tray, p: [0, 0.06, -d / 2 + t / 2] },
    { g: box(t, 0.12, d - 2 * t), c: tray, p: [w / 2 - t / 2, 0.06, 0] },
    { g: box(t, 0.12, d - 2 * t), c: tray, p: [-w / 2 + t / 2, 0.06, 0] },
    { g: box(0.3, 0.05, 0.012), c: tab, p: [0, 0.065, d / 2 + 0.006] },
  ];
}

export function binGeometry(id: IngredientId, tray: string, detail: boolean): BufferGeometry {
  const parts = crateParts(tray, C(id));
  if (id !== 'ice') for (const { at, yaw, s } of PILE) parts.push(...place(pieceParts(id, detail), at, yaw, s));
  return merge(parts);
}

export function iceBinGeometry(): BufferGeometry {
  return merge(PILE.flatMap(({ at, yaw, s }) => place(iceParts(), at, yaw, s)));
}

export function pileParts(id: IngredientId, at: V3, detail: boolean, scale = 1): Part[] {
  return PILE.flatMap(({ at: p, yaw, s }) =>
    place(id === 'ice' ? iceParts() : pieceParts(id, detail), [at[0] + p[0] * scale, at[1] + p[1] * scale, at[2] + p[2] * scale], yaw, s * scale));
}
