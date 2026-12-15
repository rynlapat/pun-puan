import type { DecorId } from '@pun-puan/shared';
import { Box3, Euler, Matrix4, PerspectiveCamera, Quaternion, Vector3, type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { swayYaw } from './anim';
import * as D from './decor';
import {
  CAMERA_POS, CAMERA_TARGET, NO_FRAMING, SHOP_PANEL, binPosition, blenderX, partFraming, seatX, shopFraming, type Framing,
} from './layout';

describe('seatX', () => {
  it('spreads 2, 3 and 4 seats at the exact contract positions', () => {
    expect([0, 1].map((s) => seatX(s, 2))).toEqual([-1.2, 1.2]);
    expect([0, 1, 2].map((s) => seatX(s, 3))).toEqual([-2, 0, 2]);
    expect([0, 1, 2, 3].map((s) => seatX(s, 4))).toEqual([-2.4, -0.8, 0.8, 2.4]);
  });
});

describe('binPosition', () => {
  it('puts up to 8 bins in one row, left to right', () => {
    const ps = [0, 1, 2, 3, 4].map((i) => binPosition(i, 5));
    expect(new Set(ps.map((p) => p[2])).size).toBe(1);
    const xs = ps.map((p) => p[0]);
    expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    expect(new Set(xs).size).toBe(5);
  });

  it('uses two rows for 15 bins, all positions distinct', () => {
    const ps = Array.from({ length: 15 }, (_, i) => binPosition(i, 15));
    expect(new Set(ps.map((p) => p[2])).size).toBe(2);
    expect(new Set(ps.map((p) => p.join(','))).size).toBe(15);
  });

  it('keeps every bin within |x| ≤ 3.4 for every count', () => {
    for (let count = 1; count <= 15; count++) {
      for (let i = 0; i < count; i++) {
        const [x, y, z] = binPosition(i, count);
        expect(Math.abs(x)).toBeLessThanOrEqual(3.4);
        expect(Number.isFinite(y) && Number.isFinite(z)).toBe(true);
      }
    }
  });
});

describe('blenderX', () => {
  it('centres one blender and keeps two apart', () => {
    expect(blenderX(0, 1)).toBe(0);
    expect(blenderX(0, 2)).toBeLessThan(0);
    expect(blenderX(1, 2)).toBeGreaterThan(0);
  });
});

function camera(w: number, h: number, yaw: number, f: Framing): PerspectiveCamera {
  const c = new PerspectiveCamera(40, w / h, 0.5, 70);
  const arm = Math.hypot(CAMERA_POS[0] - CAMERA_TARGET[0], CAMERA_POS[2] - CAMERA_TARGET[2]);
  c.position.set(CAMERA_TARGET[0] + Math.sin(yaw) * arm, CAMERA_POS[1], CAMERA_TARGET[2] + Math.cos(yaw) * arm);
  c.lookAt(CAMERA_TARGET[0], CAMERA_TARGET[1], CAMERA_TARGET[2]);
  c.zoom = f.zoom;
  if (f.shiftX !== 0 || f.shiftY !== 0) c.setViewOffset(w, h, f.shiftX, f.shiftY, w, h);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  return c;
}

const DECOR: Record<DecorId, { g: BufferGeometry; at?: [number, number, number] }[]> = {
  plant: [{ g: D.plantGeometry(true) }],
  balloons: [{ g: D.balloonGeometry() }],
  menu_board: [{ g: D.menuBoardGeometry() }],
  lamp: [-1.6, 1.6].map((x) => ({ g: D.pendantGeometry('#ffffff'), at: [x, 6.05 - 2.6, 0] as [number, number, number] })),
  fruit_shelf: [{ g: D.fruitShelfGeometry(true) }],
  neon_sign: [{ g: D.plateGeometry(), at: [0.04, 0.2, 0] }],
  lucky_cat: [{ g: D.luckyCatGeometry() }],
  aquarium: [{ g: D.aquariumBaseGeometry() }, { g: D.tankGeometry(), at: [0, 1.29, 0] }],
};

function screenBox(id: DecorId, c: PerspectiveCamera, w: number, h: number) {
  const spot = D.DECOR_SPOTS[id];
  const place = new Matrix4().compose(new Vector3(...spot.at), new Quaternion().setFromEuler(new Euler(0, spot.yaw, 0)), new Vector3(1, 1, 1));
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const part of DECOR[id]) {
    part.g.computeBoundingBox();
    const b = new Box3().copy(part.g.boundingBox!).translate(new Vector3(...(part.at ?? [0, 0, 0])));
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) {
      const v = new Vector3(x, y, z).applyMatrix4(place).project(c);
      const sx = ((v.x + 1) / 2) * w;
      const sy = ((1 - v.y) / 2) * h;
      x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy);
    }
  }
  return { x0, x1, y0, y1 };
}

const SIZES: [number, number][] = [[1280, 800], [1280, 720], [1366, 768], [1440, 900], [1920, 1080]];
const SWAY = [swayYaw(9, false), swayYaw(10.5, false), 0, swayYaw(1.5, false), swayYaw(3, false)];
const panelLeft = (w: number) => w - Math.min(SHOP_PANEL.width, w - 2 * SHOP_PANEL.margin) - SHOP_PANEL.margin;

describe('shopFraming', () => {
  it('without it, the lucky cat and the aquarium sit behind the docked shop panel (QA K5)', () => {
    const cam = camera(1280, 800, 0, NO_FRAMING);
    for (const id of ['lucky_cat', 'aquarium'] as const) expect(screenBox(id, cam, 1280, 800).x1).toBeGreaterThan(panelLeft(1280));
  });

  it('shows the lucky cat and the aquarium whole, left of the panel, at every size and sway angle', () => {
    for (const [w, h] of SIZES) {
      const f = shopFraming(w, h);
      for (const yaw of SWAY) {
        const cam = camera(w, h, yaw, f);
        for (const id of ['lucky_cat', 'aquarium'] as const) {
          const b = screenBox(id, cam, w, h);
          const where = `${id} at ${w}x${h}, yaw ${((yaw * 180) / Math.PI).toFixed(0)}°`;
          expect(b.x0, where).toBeGreaterThanOrEqual(0);
          expect(b.x1, where).toBeLessThanOrEqual(panelLeft(w));
          expect(b.y0, where).toBeGreaterThanOrEqual(0);
          expect(b.y1, where).toBeLessThanOrEqual(h);
        }
      }
    }
  });

  it('keeps every other decoration in view left of the panel too (the far-left ones mostly, at the widest sway)', () => {
    for (const [w, h] of SIZES) {
      const f = shopFraming(w, h);
      for (const yaw of SWAY) {
        const cam = camera(w, h, yaw, f);
        for (const id of ['plant', 'menu_board', 'neon_sign'] as const) {
          const b = screenBox(id, cam, w, h);
          expect(b.x0, `${id} ${w}x${h}`).toBeGreaterThanOrEqual(0);
          expect(b.x1, `${id} ${w}x${h}`).toBeLessThanOrEqual(panelLeft(w));
        }
        const lamp = screenBox('lamp', cam, w, h);
        expect(lamp.x0).toBeGreaterThanOrEqual(0);
        expect(lamp.x1).toBeLessThanOrEqual(panelLeft(w));
        expect(lamp.y1).toBeLessThanOrEqual(h);
        for (const id of ['fruit_shelf', 'balloons'] as const) {
          const b = screenBox(id, cam, w, h);
          const shown = (Math.min(b.x1, panelLeft(w)) - Math.max(b.x0, 0)) / (b.x1 - b.x0);
          expect(shown, `${id} ${w}x${h}`).toBeGreaterThan(0.6);
        }
      }
    }
  });

  it('zooms out and moves the picture left, never zooming in', () => {
    for (const [w, h] of SIZES) {
      const f = shopFraming(w, h);
      expect(f.zoom).toBeGreaterThan(0.45);
      expect(f.zoom).toBeLessThan(1);
      expect(f.shiftX).toBeGreaterThan(0);
      expect(f.shiftY).toBe(0);
    }
    expect(shopFraming(4000, 600).zoom).toBe(1);
  });

  it('is no framing for a canvas with no size or no room left of the panel', () => {
    expect(shopFraming(0, 0)).toEqual(NO_FRAMING);
    expect(shopFraming(1280, 0)).toEqual(NO_FRAMING);
    expect(shopFraming(400, 800)).toEqual(NO_FRAMING);
  });

  it('partFraming blends from no framing to the full one', () => {
    const f = shopFraming(1280, 800);
    expect(partFraming(f, 0)).toEqual(NO_FRAMING);
    expect(partFraming(f, 1)).toEqual(f);
    const half = partFraming(f, 0.5);
    expect(half.zoom).toBeCloseTo((1 + f.zoom) / 2);
    expect(half.shiftX).toBeCloseTo(f.shiftX / 2);
  });
});
