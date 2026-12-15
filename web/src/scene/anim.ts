import { SIM, type Blender, type Customer } from '@pun-puan/shared';
import { BACK_WALL_Z, DOOR, SEAT_Z } from './layout';

export const WALK_IN_MS = 600;
export const FALL_SEC = 0.3;

export function clamp01(v: number): number {
  if (!(v > 0)) return 0;
  return v > 1 ? 1 : v;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export const easeOutQuad = (t: number): number => 1 - (1 - t) * (1 - t);
export const easeInQuad = (t: number): number => t * t;
export const easeOutBack = (t: number): number => {
  const c = 1.7;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

export function walkInProgress(arrivedAtMs: number, timeMs: number): number {
  return clamp01((timeMs - arrivedAtMs) / WALK_IN_MS);
}

export function leaveProgress(c: Pick<Customer, 'phase' | 'leaveAtMs'>, timeMs: number): number {
  if (c.phase !== 'leaving' || c.leaveAtMs === null) return 0;
  return clamp01((timeMs - (c.leaveAtMs - SIM.leaveMs)) / SIM.leaveMs);
}

interface Pt { x: number; z: number }
export const DOOR_OUT: Pt = { x: DOOR.x, z: BACK_WALL_Z - 0.8 };
export const DOOR_IN: Pt = { x: DOOR.x, z: BACK_WALL_Z + 0.9 };

function along(pts: readonly Pt[], t: number): Pt & { yaw: number } {
  const lens = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i]!.x, p.z - pts[i]!.z));
  let d = clamp01(t) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const len = lens[i]!;
    if (d <= len || i === lens.length - 1) {
      const f = len > 0 ? clamp01(d / len) : 1;
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    d -= len;
  }
  const last = pts[pts.length - 1]!;
  return { ...last, yaw: 0 };
}

export interface Pose { x: number; z: number; yaw: number; opacity: number; moving: boolean }

export function customerPose(
  c: Pick<Customer, 'arrivedAtMs' | 'phase' | 'leaveAtMs'>,
  timeMs: number,
  x: number,
  reduced: boolean,
): Pose {
  const w = walkInProgress(c.arrivedAtMs, timeMs);
  const l = leaveProgress(c, timeMs);
  if (reduced) return { x, z: SEAT_Z, yaw: 0, opacity: Math.min(w, 1 - l), moving: false };
  const seat = { x, z: SEAT_Z };
  if (l > 0) {
    const opacity = 1 - smoothstep(0.45, 1, l);
    const k = smoothstep(0.3, 1, l);
    if (k === 0) return { x, z: SEAT_Z, yaw: 0, opacity, moving: false };
    const p = along([seat, DOOR_IN, DOOR_OUT], easeInQuad(k) * 0.55);
    return { x: p.x, z: p.z, yaw: p.yaw, opacity, moving: true };
  }
  if (w < 1) {
    const p = along([DOOR_OUT, DOOR_IN, seat], easeOutQuad(w));
    return { x: p.x, z: p.z, yaw: p.yaw, opacity: smoothstep(0, 0.3, w), moving: true };
  }
  return { x, z: SEAT_Z, yaw: 0, opacity: 1, moving: false };
}

export function blendProgress(b: Blender, timeMs: number, blendMs: number): number {
  if (b.status === 'ready') return 1;
  if (b.status !== 'blending' || b.doneAtMs === null) return 0;
  return clamp01(1 - (b.doneAtMs - timeMs) / blendMs);
}

export function fallProgress(addedAtSec: number, nowSec: number, reduced: boolean): number {
  if (reduced) return 1;
  return clamp01((nowSec - addedAtSec) / FALL_SEC);
}

export type PatienceLevel = 'ok' | 'warn' | 'low';
export function patienceLevel(frac: number): PatienceLevel {
  if (frac > 0.5) return 'ok';
  if (frac > 0.25) return 'warn';
  return 'low';
}

const SWAY = (8 * Math.PI) / 180;
export function swayYaw(seconds: number, reduced: boolean): number {
  if (reduced) return 0;
  return SWAY * Math.sin((2 * Math.PI * seconds) / 12);
}

export function approach(from: number, to: number, dt: number, reduced: boolean): number {
  if (reduced || !Number.isFinite(from)) return to;
  const next = from + (to - from) * Math.min(1, Math.max(0, dt) * 6);
  return Math.abs(to - next) < 0.001 ? to : next;
}
