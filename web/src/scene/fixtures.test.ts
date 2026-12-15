import { INGREDIENTS, LEVELS, type Customer, type IngredientId } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import { fixture, fixtureIngredients } from './fixtures';

const ALL = INGREDIENTS.map((i) => i.id);
const order = (id: IngredientId) => ALL.indexOf(id);

function expectValidOrder(c: Customer, owned: readonly IngredientId[]) {
  expect(c.order.length).toBeGreaterThanOrEqual(2);
  expect(c.order.length).toBeLessThanOrEqual(4);
  expect([...c.order].sort((a, b) => order(a) - order(b))).toEqual(c.order);
  for (const id of c.order) {
    expect(owned).toContain(id);
    expect(c.order.filter((x) => x === id).length).toBeLessThanOrEqual(2);
  }
  expect(c.look).toBeGreaterThanOrEqual(0);
  expect(c.look).toBeLessThan(1);
}

describe('fixtures', () => {
  it('busy: level 15, all 15 owned, 4 waiting customers with falling patience', () => {
    const s = fixture('busy', 2)!;
    expect(s.status).toBe('playing');
    expect(s.config.level).toBe(LEVELS[14]);
    expect(s.config.ingredients).toEqual(ALL);
    expect(fixtureIngredients('busy')).toEqual(ALL);
    expect(s.customers.map((c) => c.seat)).toEqual([0, 1, 2, 3]);
    expect(s.customers.map((c) => c.rank)).toEqual(['student', 'office', 'vip', 'celebrity']);
    expect(s.customers.map((c) => Math.round((c.leftMs / c.patienceMs) * 100) / 100)).toEqual([0.9, 0.6, 0.3, 0.1]);
    for (const c of s.customers) {
      expect(c.phase).toBe('waiting');
      expect(c.mood).toBeNull();
      expect(s.timeMs - c.arrivedAtMs).toBeGreaterThanOrEqual(600);
      expectValidOrder(c, s.config.ingredients);
    }
    expect(new Set(s.customers.map((c) => c.id)).size).toBe(4);
    expect(s.blenders).toHaveLength(2);
    expect(s.blenders[0]).toMatchObject({ status: 'idle', doneAtMs: null });
    expect(s.blenders[0]!.items).toHaveLength(3);
    expect(s.blenders[1]!.status).toBe('ready');
  });

  it('busy with one blender keeps config and state consistent', () => {
    const s = fixture('busy', 1)!;
    expect(s.config.blenders).toBe(1);
    expect(s.blenders).toHaveLength(1);
    expect(s.activeBlender).toBe(0);
  });

  it('leaving: seat 0 served (+24) and seat 2 timed out, both still visible', () => {
    const s = fixture('leaving', 2)!;
    const served = s.customers.find((c) => c.seat === 0)!;
    const gone = s.customers.find((c) => c.seat === 2)!;
    expect(served).toMatchObject({ phase: 'leaving', mood: 'served', paid: 24 });
    expect(gone).toMatchObject({ phase: 'leaving', mood: 'timeout', paid: 0, leftMs: 0 });
    for (const c of [served, gone]) expect(c.leaveAtMs! - s.timeMs).toBeGreaterThan(60_000);
    expect(s.blenders[0]!.status).toBe('blending');
  });

  it('empty: playing with no customers; menu: no sim at all', () => {
    const s = fixture('empty', 1)!;
    expect(s.status).toBe('playing');
    expect(s.customers).toEqual([]);
    expect(fixture('menu', 2)).toBeNull();
  });
});

describe('liveFrame (demo ?live=1)', () => {
  const base = { ...fixture('busy', 2)!, customers: [] };
  it('walks a student in, blends, serves, and lets a VIP time out', async () => {
    const { liveFrame } = await import('./fixtures');
    const at = (ms: number) => liveFrame(base, ms);
    expect(at(0).customers.map((c) => c.rank)).toEqual(['student']);
    expect(at(1300).blenders[0]).toMatchObject({ status: 'idle', items: ['banana', 'strawberry'] });
    expect(at(2500).blenders[0]!.status).toBe('blending');
    expect(at(4000).blenders[0]!.status).toBe('ready');
    expect(at(4600).customers.find((c) => c.rank === 'student')).toMatchObject({ phase: 'leaving', mood: 'served', paid: 18 });
    expect(at(6200).customers.find((c) => c.rank === 'vip')).toMatchObject({ phase: 'leaving', mood: 'timeout' });
    expect(at(6900).customers).toEqual([]);
    expect(at(7000 + 100).timeMs).toBeGreaterThan(at(6900).timeMs);
    expect(at(7000).customers[0]!.id).not.toBe(at(0).customers[0]!.id);
  });
});
