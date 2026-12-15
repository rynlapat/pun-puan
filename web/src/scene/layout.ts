
export const CAMERA_POS = [0, 5.2, 7.5] as const;
export const CAMERA_TARGET = [0, 1.2, -1] as const;

export const COUNTER_TOP = 1.0;
export const COUNTER_FRONT_Z = 1.15;
export const COUNTER_BACK_Z = -0.6;
export const COUNTER_HALF_W = 4.5;

export const SEAT_Z = -1.6;
export const BLENDER_Z = -0.28;
export const BLENDER_SCALE = 0.8;
export const BIN_RISER = 0.16;

export const BACK_WALL_Z = -5;
export const ROOM_HALF_W = 7.5;
export const WALL_H = 5.6;
export const DOOR = { x: -4.6, width: 1.35, height: 2.6 } as const;
export const WINDOW = { x: 3.3, width: 2.8, bottom: 1.45, top: 3.35 } as const;

const SEATS: Record<2 | 3 | 4, readonly number[]> = {
  2: [-1.2, 1.2],
  3: [-2, 0, 2],
  4: [-2.4, -0.8, 0.8, 2.4],
};

export function seatX(seat: number, maxCustomers: 2 | 3 | 4): number {
  const row = SEATS[maxCustomers] ?? SEATS[4];
  const i = Math.max(0, Math.min(row.length - 1, Math.trunc(seat) || 0));
  return row[i] ?? 0;
}

const BIN_STEP = 0.86;
const BIN_MAX_X = 3.4;
const ROW_SINGLE_Z = 0.5;
const ROW_BACK_Z = 0.2;
const ROW_FRONT_Z = 0.76;

function rowX(i: number, n: number): number {
  const step = n > 1 ? Math.min(BIN_STEP, (2 * BIN_MAX_X) / (n - 1)) : 0;
  return (i - (n - 1) / 2) * step;
}

export function binPosition(index: number, count: number): [number, number, number] {
  if (count <= 8) return [rowX(index, count), COUNTER_TOP, ROW_SINGLE_Z];
  const back = Math.ceil(count / 2);
  if (index < back) return [rowX(index, back), COUNTER_TOP + BIN_RISER, ROW_BACK_Z];
  return [rowX(index - back, count - back), COUNTER_TOP, ROW_FRONT_Z];
}

export function blenderX(index: number, count: 1 | 2): number {
  if (count === 1) return 0;
  return index === 0 ? -0.58 : 0.58;
}

export const SHOP_PANEL = { width: 440, margin: 16 } as const;

export interface Framing { zoom: number; shiftX: number; shiftY: number }
export const NO_FRAMING: Framing = { zoom: 1, shiftX: 0, shiftY: 0 };

const CAFE_SPAN = 1.72;
const CAFE_CENTRE = 0.05;
const MIN_ZOOM = 0.45;

export function shopFraming(width: number, height: number): Framing {
  if (!(width > 0 && height > 0)) return NO_FRAMING;
  const { width: panelW, margin } = SHOP_PANEL;
  const free = width - Math.min(panelW, width - 2 * margin) - margin;
  if (!(free > 2 * margin)) return NO_FRAMING;
  const zoom = Math.max(MIN_ZOOM, Math.min(1, (free - 2 * margin) / (CAFE_SPAN * height)));
  return { zoom, shiftX: width / 2 - free / 2 + CAFE_CENTRE * height * zoom, shiftY: 0 };
}

export function partFraming(f: Framing, k: number): Framing {
  return { zoom: 1 + (f.zoom - 1) * k, shiftX: f.shiftX * k, shiftY: f.shiftY * k };
}
