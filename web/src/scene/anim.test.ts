import { SIM, type Blender } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import {
  approach, blendProgress, clamp01, customerPose, fallProgress, leaveProgress, patienceLevel, swayYaw, walkInProgress, WALK_IN_MS,
} from './anim';
import { SEAT_Z } from './layout';

const waiting = (arrivedAtMs: number) => ({ arrivedAtMs, phase: 'waiting' as const, leaveAtMs: null });
const leaving = (arrivedAtMs: number, leaveAtMs: number) => ({ arrivedAtMs, phase: 'leaving' as const, leaveAtMs });

describe('clamp01', () => {
  it('clamps and maps NaN to 0', () => {
    expect([clamp01(-1), clamp01(0.4), clamp01(3), clamp01(Number.NaN)]).toEqual([0, 0.4, 1, 0]);
  });
});

describe('walk in and leave progress', () => {
  it('walks in over 600 ms after arrival', () => {
    expect(WALK_IN_MS).toBe(600);
    expect(walkInProgress(1000, 1000)).toBe(0);
    expect(walkInProgress(1000, 1300)).toBe(0.5);
    expect(walkInProgress(1000, 5000)).toBe(1);
  });

  it('leaves over SIM.leaveMs, 0 while waiting or before the leave starts', () => {
    expect(leaveProgress(waiting(0), 9999)).toBe(0);
    const c = leaving(0, 10_000);
    expect(leaveProgress(c, 10_000 - SIM.leaveMs)).toBe(0);
    expect(leaveProgress(c, 10_000 - SIM.leaveMs / 2)).toBe(0.5);
    expect(leaveProgress(c, 10_000)).toBe(1);
    expect(leaveProgress(leaving(0, 3_600_000), 1000)).toBe(0);
  });
});

describe('customerPose', () => {
  it('starts at the door, invisible, and ends at the seat facing the camera', () => {
    const start = customerPose(waiting(0), 0, 0.8, false);
    expect(start.opacity).toBe(0);
    expect(start.z).toBeLessThan(SEAT_Z - 2);
    const mid = customerPose(waiting(0), 300, 0.8, false);
    expect(mid.moving).toBe(true);
    const end = customerPose(waiting(0), 600, 0.8, false);
    expect(end).toEqual({ x: 0.8, z: SEAT_Z, yaw: 0, opacity: 1, moving: false });
  });

  it('only fades under reduced motion', () => {
    const mid = customerPose(waiting(0), 300, -2.4, true);
    expect(mid).toEqual({ x: -2.4, z: SEAT_Z, yaw: 0, opacity: 0.5, moving: false });
    const out = customerPose(leaving(0, 10_000), 10_000 - (SIM.leaveMs * 3) / 4, -2.4, true);
    expect(out.x).toBe(-2.4);
    expect(out.z).toBe(SEAT_Z);
    expect(out.opacity).toBeCloseTo(0.75);
  });

  it('walks back towards the door and fades out while leaving', () => {
    const end = customerPose(leaving(0, 10_000), 10_000, 0.8, false);
    expect(end.opacity).toBe(0);
    expect(end.z).toBeLessThan(SEAT_Z);
    const reacting = customerPose(leaving(0, 10_000), 10_000 - SIM.leaveMs, 0.8, false);
    expect(reacting).toMatchObject({ x: 0.8, z: SEAT_Z, opacity: 1 });
  });
});

describe('blendProgress', () => {
  const b = (status: Blender['status'], doneAtMs: number | null): Blender => ({ items: ['banana'], status, doneAtMs });
  it('is 0 idle, 1 ready and runs from 0 to 1 while blending', () => {
    expect(blendProgress(b('idle', null), 500, 1500)).toBe(0);
    expect(blendProgress(b('ready', 100), 500, 1500)).toBe(1);
    expect(blendProgress(b('blending', 1500), 0, 1500)).toBe(0);
    expect(blendProgress(b('blending', 1500), 900, 1500)).toBeCloseTo(0.6);
    expect(blendProgress(b('blending', 1500), 2000, 1500)).toBe(1);
  });
});

describe('fallProgress', () => {
  it('drops an item over 300 ms, instantly under reduced motion', () => {
    expect(fallProgress(1, 1, false)).toBe(0);
    expect(fallProgress(1, 1.15, false)).toBeCloseTo(0.5);
    expect(fallProgress(1, 1.4, false)).toBe(1);
    expect(fallProgress(1, 1, true)).toBe(1);
  });
});

describe('patienceLevel', () => {
  it('is green above 50 %, yellow above 25 %, red below', () => {
    expect(patienceLevel(0.9)).toBe('ok');
    expect(patienceLevel(0.51)).toBe('ok');
    expect(patienceLevel(0.5)).toBe('warn');
    expect(patienceLevel(0.26)).toBe('warn');
    expect(patienceLevel(0.25)).toBe('low');
    expect(patienceLevel(0)).toBe('low');
  });
});

describe('swayYaw', () => {
  it('sways ±8° over 12 s and is still under reduced motion', () => {
    expect(swayYaw(0, false)).toBeCloseTo(0);
    expect(swayYaw(3, false)).toBeCloseTo((8 * Math.PI) / 180);
    expect(swayYaw(9, false)).toBeCloseTo((-8 * Math.PI) / 180);
    expect(swayYaw(3, true)).toBe(0);
  });
});

describe('approach (the shop framing easing in and out)', () => {
  it('moves part of the way each frame, never past the target, and settles exactly within 1.5 s', () => {
    let k = 0;
    const seen: number[] = [];
    for (let frame = 0; frame < 90; frame++) {
      k = approach(k, 1, 1 / 60, false);
      seen.push(k);
    }
    expect(seen[0]).toBeGreaterThan(0);
    expect(seen[0]).toBeLessThan(0.2);
    expect(seen[29]).toBeGreaterThan(0.95);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]!);
    expect(Math.max(...seen)).toBeLessThanOrEqual(1);
    expect(seen.at(-1)).toBe(1);
    expect(approach(1, 0, 1 / 60, false)).toBeGreaterThan(0.8);
  });

  it('jumps straight there under reduced motion', () => {
    expect(approach(0, 1, 1 / 60, true)).toBe(1);
    expect(approach(0.4, 0, 1 / 60, true)).toBe(0);
  });

  it('copes with odd frame times', () => {
    expect(approach(0, 1, 5, false)).toBe(1);
    expect(approach(0.5, 1, -1, false)).toBe(0.5);
    expect(approach(Number.NaN, 1, 1 / 60, false)).toBe(1);
  });
});
