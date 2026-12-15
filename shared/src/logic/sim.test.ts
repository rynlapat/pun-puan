import { describe, expect, it } from 'vitest';
import { INGREDIENTS, LEVELS, RANKS, type IngredientId, type LevelDef } from '../catalogue';
import type {
  ActionResult, Blender, Customer, RejectReason, Rng, SimConfig, SimEvent, SimResult, SimState,
} from '../sim-types';
import { mulberry32 } from './rng';
import {
  addIngredient, blend, createSim, freeSeats, generateOrder, orderMatches, patienceMsFor, payFor,
  pickRank, selectBlender, serve, step, trash,
} from './sim';

const STARTERS: readonly IngredientId[] = ['banana', 'strawberry', 'mango', 'milk', 'ice'];
const L1 = LEVELS[0]!;
const L3 = LEVELS[2]!;
const C1: SimConfig = {
  level: LEVELS[0]!, ingredients: ['banana', 'strawberry', 'mango', 'milk', 'ice'], blendMs: 1500, blenders: 1, patienceBonus: 0,
};
const C2: SimConfig = { ...C1, blenders: 2 };
const NEVER = 1e9;
const catalogueIndex = (id: IngredientId): number => INGREDIENTS.findIndex((i) => i.id === id);

function scripted(...values: number[]): Rng & { left(): number } {
  let i = 0;
  const rng = (): number => {
    if (i >= values.length) throw new Error(`scripted rng ran out after ${values.length} values`);
    return values[i++]!;
  };
  return Object.assign(rng, { left: () => values.length - i });
}

const idle = (): Blender => ({ items: [], status: 'idle', doneAtMs: null });
const jar = (...items: IngredientId[]): Blender => ({ items, status: 'idle', doneAtMs: null });
const ready = (...items: IngredientId[]): Blender => ({ items, status: 'ready', doneAtMs: 0 });
const blending = (doneAtMs: number, ...items: IngredientId[]): Blender => ({ items, status: 'blending', doneAtMs });

function customer(over: Partial<Customer> = {}): Customer {
  return {
    id: 1, seat: 0, rank: 'regular', order: ['banana', 'milk'],
    arrivedAtMs: 0, patienceMs: 30000, leftMs: 30000,
    phase: 'waiting', mood: null, leaveAtMs: null, paid: 0, look: 0.5,
    ...over,
  };
}

function state(over: Partial<SimState> = {}, config: SimConfig = C1): SimState {
  return {
    config, timeMs: 0, status: 'playing', customers: [],
    blenders: Array.from({ length: config.blenders }, idle), activeBlender: 0,
    nextSpawnMs: NEVER, nextId: 1, coins: 0, tips: 0, served: 0, wrong: 0, timedOut: 0,
    ...over,
  };
}

function run(s: SimState, ms: number, rng: Rng = mulberry32(1)): SimResult {
  const events: SimEvent[] = [];
  for (let left = ms; left > 0; left -= 100) {
    const r = step(s, Math.min(100, left), rng);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
}

function ok(r: ActionResult): SimResult {
  if (!r.ok) throw new Error(`action rejected: ${r.reason}`);
  return r;
}

const no = (reason: RejectReason) => ({ ok: false, reason });

describe('payFor', () => {
  it.each([
    { order: ['banana', 'milk'], rank: 'office', left: 14300, patience: 28600, want: { pay: 9, tip: 2 } },
    { order: ['avocado', 'avocado', 'dragonfruit', 'honey'], rank: 'celebrity', left: 9000, patience: 9000, want: { pay: 102, tip: 51 } },
    { order: ['ice', 'ice'], rank: 'student', left: 1, patience: 35000, want: { pay: 3, tip: 0 } },
    { order: ['strawberry', 'mango', 'mango'], rank: 'vip', left: 6000, patience: 12000, want: { pay: 33, tip: 8 } },
    { order: ['banana', 'milk'], rank: 'regular', left: 15000, patience: 30000, want: { pay: 7, tip: 1 } },
    { order: ['milk', 'ice'], rank: 'office', left: 22000, patience: 22000, want: { pay: 7, tip: 3 } },
  ] as const)('$rank $order with $left of $patience ms left', ({ order, rank, left, patience, want }) => {
    expect(payFor(order, rank, left, patience)).toEqual(want);
  });
});

describe('patienceMsFor', () => {
  it('scales the rank patience by the bell bonus and rounds', () => {
    expect(patienceMsFor('office', 0.3)).toBe(28600);
    expect(patienceMsFor('celebrity', 0)).toBe(9000);
    expect(patienceMsFor('regular', 0.15)).toBe(34500);
  });
});

describe('orderMatches', () => {
  it('ignores the order the items went in', () => {
    expect(orderMatches(['banana', 'milk'], ['milk', 'banana'])).toBe(true);
  });

  it('needs the same count of every kind', () => {
    expect(orderMatches(['banana', 'banana', 'milk'], ['banana', 'milk', 'milk'])).toBe(false);
  });

  it('rejects extra or missing items', () => {
    expect(orderMatches(['banana', 'milk'], ['banana', 'milk', 'ice'])).toBe(false);
    expect(orderMatches(['banana', 'milk', 'ice'], ['banana', 'milk'])).toBe(false);
  });
});

describe('pickRank', () => {
  it('level 1 only sends students and regulars', () => {
    const rng = mulberry32(3);
    const seen = new Set(Array.from({ length: 2000 }, () => pickRank(L1, rng)));
    expect([...seen].sort()).toEqual(['regular', 'student']);
  });

  it('level 15 sends about 6% celebrities and never a student', () => {
    const rng = mulberry32(15);
    const ranks = Array.from({ length: 20000 }, () => pickRank(LEVELS[14]!, rng));
    const celebrityShare = ranks.filter((r) => r === 'celebrity').length / ranks.length;
    expect(celebrityShare).toBeGreaterThanOrEqual(0.05);
    expect(celebrityShare).toBeLessThanOrEqual(0.07);
    expect(ranks).not.toContain('student');
  });

  it('walks the weights in RANKS order with r = rng() * 100 and a strict bound', () => {
    expect(pickRank(L1, () => 0)).toBe('student');
    expect(pickRank(L1, () => 0.4999)).toBe('student');
    expect(pickRank(L1, () => 0.5)).toBe('regular');
    const L12 = LEVELS[11]!;
    expect(pickRank(L12, () => 0)).toBe('regular');
    expect(pickRank(L12, () => 0.25)).toBe('office');
    expect(pickRank(L12, () => 0.75)).toBe('vip');
    expect(pickRank(L12, () => 0.97)).toBe('celebrity');
  });

  it('always returns a rank the level can send, even for an out-of-range rng value', () => {
    for (const level of [L1, LEVELS[14]!]) {
      const r = pickRank(level, () => 1);
      expect(level.rankWeights[RANKS.findIndex((x) => x.id === r)]).toBeGreaterThan(0);
    }
  });
});

describe('generateOrder', () => {
  it('level 6: 2–4 owned items, at most 2 of a kind, in catalogue order, every length seen', () => {
    const rng = mulberry32(6);
    const lengths = new Set<number>();
    for (let i = 0; i < 1000; i++) {
      const order = generateOrder(LEVELS[5]!, STARTERS, rng);
      lengths.add(order.length);
      expect(order.length).toBeGreaterThanOrEqual(2);
      expect(order.length).toBeLessThanOrEqual(4);
      for (const id of order) {
        expect(STARTERS).toContain(id);
        expect(order.filter((x) => x === id).length).toBeLessThanOrEqual(2);
      }
      for (let k = 1; k < order.length; k++) {
        expect(catalogueIndex(order[k - 1]!)).toBeLessThanOrEqual(catalogueIndex(order[k]!));
      }
    }
    expect([...lengths].sort()).toEqual([2, 3, 4]);
  });

  it('only uses owned ids, sorted by catalogue position (not by name)', () => {
    const owned: IngredientId[] = ['honey', 'ice', 'kiwi'];
    const rng = mulberry32(8);
    for (let i = 0; i < 300; i++) {
      const order = generateOrder(LEVELS[14]!, owned, rng);
      for (const id of order) expect(owned).toContain(id);
      const sorted = [...order].sort((a, b) => catalogueIndex(a) - catalogueIndex(b));
      expect(order).toEqual(sorted);
    }
    expect(generateOrder({ ...L1, itemsMin: 3, itemsMax: 3 }, owned, scripted(0, 0, 0.5, 0.9))).toEqual(['ice', 'kiwi', 'honey']);
  });

  it('with all 15 owned, any of them can appear and nothing else', () => {
    const all = INGREDIENTS.map((i) => i.id);
    const rng = mulberry32(15);
    const seen = new Set<IngredientId>();
    for (let i = 0; i < 2000; i++) for (const id of generateOrder(LEVELS[14]!, all, rng)) seen.add(id);
    expect([...seen].sort()).toEqual([...all].sort());
  });

  it('draws the length first: n = itemsMin + floor(rng() * (itemsMax - itemsMin + 1))', () => {
    const L6 = LEVELS[5]!;
    const rng = scripted(0.5, 0.9, 0.7, 0);
    expect(generateOrder(L6, STARTERS, rng)).toEqual(['banana', 'milk', 'ice']);
    expect(rng.left()).toBe(0);
  });

  it('re-picks an id that is already in the order twice', () => {
    const four: LevelDef = { ...L1, itemsMin: 4, itemsMax: 4 };
    const rng = scripted(0.5, 0, 0.1, 0.15, 0.95, 0.05, 0.3);
    expect(generateOrder(four, STARTERS, rng)).toEqual(['banana', 'banana', 'strawberry', 'ice']);
    expect(rng.left()).toBe(0);
  });

  it('never needs more than 2 of what is owned, so tiny ingredient lists cannot loop forever', () => {
    expect(generateOrder(LEVELS[14]!, ['milk'], mulberry32(1))).toEqual(['milk', 'milk']);
    expect(generateOrder(LEVELS[14]!, [], mulberry32(1))).toEqual([]);
  });
});

describe('freeSeats', () => {
  it('lists the seats of the level nobody occupies, leaving customers included', () => {
    const c3: SimConfig = { ...C1, level: L3 };
    expect(freeSeats(state({}, c3))).toEqual([0, 1, 2]);
    const s = state({
      customers: [
        customer({ id: 1, seat: 2 }),
        customer({ id: 2, seat: 0, phase: 'leaving', mood: 'served', leaveAtMs: 500 }),
      ],
    }, c3);
    expect(freeSeats(s)).toEqual([1]);
  });
});

describe('createSim', () => {
  it('starts an empty shop with one idle blender', () => {
    expect(createSim(C1)).toEqual({
      config: C1, timeMs: 0, status: 'playing', customers: [],
      blenders: [{ items: [], status: 'idle', doneAtMs: null }], activeBlender: 0,
      nextSpawnMs: 1000, nextId: 1, coins: 0, tips: 0, served: 0, wrong: 0, timedOut: 0,
    });
  });

  it('makes config.blenders blenders', () => {
    expect(createSim(C2).blenders).toEqual([idle(), idle()]);
  });
});

describe('step: time', () => {
  it('clamps dt to 100 ms', () => {
    const r = step(state({ timeMs: 500, customers: [customer({ leftMs: 20000 })] }), 5000, mulberry32(1));
    expect(r.state.timeMs).toBe(600);
    expect(r.state.customers[0]!.leftMs).toBe(19900);
  });

  it.each([-5, Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])('treats dt %s as 0', (dt) => {
    const r = step(state({ timeMs: 500, customers: [customer({ leftMs: 20000 })] }), dt, mulberry32(1));
    expect(r.state.timeMs).toBe(500);
    expect(r.state.customers[0]!.leftMs).toBe(20000);
  });
});

describe('step: spawning', () => {
  it('the first customer arrives at 1 s', () => {
    const rng = mulberry32(1);
    const before = run(createSim(C1), 999, rng);
    expect(before.state.timeMs).toBe(999);
    expect(before.state.customers).toEqual([]);
    expect(before.events).toEqual([]);

    const r = step(before.state, 1, rng);
    expect(r.events).toEqual([{ type: 'spawned', customerId: 1 }]);
    expect(r.state.customers).toHaveLength(1);
    const c = r.state.customers[0]!;
    expect(c).toMatchObject({ id: 1, arrivedAtMs: 1000, phase: 'waiting', mood: null, leaveAtMs: null, paid: 0 });
    expect([0, 1]).toContain(c.seat);
    expect(['student', 'regular']).toContain(c.rank);
    expect(c.order).toHaveLength(2);
    expect(c.patienceMs).toBe(c.rank === 'student' ? 35000 : 30000);
    expect(c.leftMs).toBe(c.patienceMs);
    expect(c.look).toBeGreaterThanOrEqual(0);
    expect(c.look).toBeLessThan(1);
    expect(r.state.nextId).toBe(2);
    expect(r.state.nextSpawnMs).toBeGreaterThanOrEqual(10000);
    expect(r.state.nextSpawnMs).toBeLessThanOrEqual(13000);
  });

  it('uses the rng in order: seat, rank, order, look, next gap', () => {
    const rng = scripted(0.9, 0.7, 0.5, 0.65, 0.1, 0.25, 0.5);
    const r = step(state({ timeMs: 900, nextSpawnMs: 950 }), 100, rng);
    expect(r.state.customers).toEqual([{
      id: 1, seat: 1, rank: 'regular', order: ['banana', 'milk'], arrivedAtMs: 1000,
      patienceMs: 30000, leftMs: 30000, phase: 'waiting', mood: null, leaveAtMs: null, paid: 0, look: 0.25,
    }]);
    expect(r.state.nextSpawnMs).toBe(11500);
    expect(r.state.nextId).toBe(2);
    expect(rng.left()).toBe(0);
  });

  it('picks among the free seats only', () => {
    const rng = scripted(0.6, 0.1, 0.2, 0, 0, 0.3, 0);
    const s = state({ timeMs: 900, nextSpawnMs: 1000, nextId: 4, customers: [customer({ id: 3, seat: 1 })] }, { ...C1, level: L3 });
    const r = step(s, 100, rng);
    expect(r.state.customers[1]).toMatchObject({ id: 4, seat: 2, rank: 'student', order: ['banana', 'banana'], look: 0.3 });
    expect(r.state.nextSpawnMs).toBe(9000);
    expect(rng.left()).toBe(0);
  });

  it('gives a new customer the bell bonus on top of the rank patience', () => {
    const rng = scripted(0, 0.7, 0, 0, 0.6, 0.5, 0);
    const r = step(state({ timeMs: 900, nextSpawnMs: 1000 }, { ...C1, patienceBonus: 0.3 }), 100, rng);
    expect(r.state.customers[0]).toMatchObject({ rank: 'regular', patienceMs: 39000, leftMs: 39000 });
  });

  it('waits while every seat is taken, then fills the freed seat as soon as it is free', () => {
    const s = state({
      timeMs: 1000, nextSpawnMs: 500, nextId: 3,
      customers: [
        customer({ id: 1, seat: 0 }),
        customer({ id: 2, seat: 1, phase: 'leaving', mood: 'served', leaveAtMs: 1200 }),
      ],
    });
    const rng = mulberry32(9);
    const a = step(s, 100, rng);
    expect(a.events).toEqual([]);
    expect(a.state.customers.map((c) => c.id)).toEqual([1, 2]);
    expect(a.state.nextSpawnMs).toBe(500);

    const b = step(a.state, 100, rng);
    expect(b.events).toEqual([{ type: 'spawned', customerId: 3 }]);
    expect(b.state.customers.map((c) => [c.id, c.seat])).toEqual([[1, 0], [3, 1]]);
    expect(b.state.nextSpawnMs).toBeGreaterThanOrEqual(1200 + 9000);
    expect(b.state.nextSpawnMs).toBeLessThanOrEqual(1200 + 12000);
  });

  it('does not spawn once time is up', () => {
    const r = step(state({ timeMs: 119900, nextSpawnMs: 119950 }), 100, mulberry32(1));
    expect(r.events).toEqual([{ type: 'ended' }]);
  });
});

describe('step: patience', () => {
  it('a regular customer times out after 300 steps of 100 ms, exactly once, and is gone 800 ms later', () => {
    const s = state({ customers: [customer({ id: 7 })] });
    const r299 = run(s, 29900);
    expect(r299.state.customers[0]).toMatchObject({ phase: 'waiting', leftMs: 100 });

    const r300 = run(r299.state, 100);
    expect(r300.state.customers[0]).toMatchObject({ phase: 'leaving', mood: 'timeout', leftMs: 0, leaveAtMs: 30800 });
    expect(r300.state.timedOut).toBe(1);
    expect([...r299.events, ...r300.events]).toEqual([{ type: 'timeout', customerId: 7 }]);

    const r307 = run(r300.state, 700);
    expect(r307.state.customers.map((c) => c.id)).toEqual([7]);
    expect(r307.events).toEqual([]);
    expect(r307.state.timedOut).toBe(1);

    const r308 = run(r307.state, 100);
    expect(r308.state.customers).toEqual([]);
    expect(r308.state.timedOut).toBe(1);

    expect(serve({ ...r300.state, blenders: [ready('banana', 'milk')] }, 7)).toEqual(no('no_customer'));
  });

  it('clamps leftMs at 0 and starts the walk-out from the current time', () => {
    const r = step(state({ timeMs: 4000, customers: [customer({ id: 2, leftMs: 50 })] }), 100, mulberry32(1));
    expect(r.state.customers[0]).toMatchObject({ phase: 'leaving', mood: 'timeout', leftMs: 0, leaveAtMs: 4900 });
  });
});

describe('step: blending', () => {
  it('a jar is ready blendMs after the blend starts', () => {
    let s = state({ timeMs: 200 });
    s = ok(addIngredient(s, 'banana')).state;
    s = ok(addIngredient(s, 'milk')).state;
    const b = ok(blend(s));
    expect(b.events).toEqual([{ type: 'blendStarted', blender: 0 }]);
    expect(b.state.blenders[0]).toEqual(blending(1700, 'banana', 'milk'));

    const almost = run(b.state, 1499);
    expect(almost.state.blenders[0]!.status).toBe('blending');
    expect(almost.events).toEqual([]);

    const done = step(almost.state, 1, mulberry32(1));
    expect(done.state.blenders[0]).toMatchObject({ items: ['banana', 'milk'], status: 'ready' });
    expect(done.events).toEqual([{ type: 'blendDone', blender: 0 }]);
  });

  it('reports events in rule order: blendDone, timeout, spawned', () => {
    const s = state({
      timeMs: 900, nextSpawnMs: 1000, nextId: 5,
      customers: [customer({ id: 3, seat: 0, leftMs: 100 })],
      blenders: [blending(1000, 'banana')],
    });
    expect(step(s, 100, mulberry32(1)).events).toEqual([
      { type: 'blendDone', blender: 0 },
      { type: 'timeout', customerId: 3 },
      { type: 'spawned', customerId: 5 },
    ]);
  });
});

describe('step: level end', () => {
  it('time up ends the level: waiting customers vanish uncounted, jars are discarded', () => {
    const s = state({
      timeMs: 119900, timedOut: 2, coins: 40,
      customers: [
        customer({ id: 8, seat: 0, leftMs: 20000 }),
        customer({ id: 9, seat: 1, phase: 'leaving', mood: 'served', leaveAtMs: 120500, paid: 9 }),
      ],
      blenders: [blending(121000, 'banana', 'milk')],
    });
    const r = step(s, 100, mulberry32(1));
    expect(r.events).toEqual([{ type: 'ended' }]);
    expect(r.state.status).toBe('ended');
    expect(r.state.timeMs).toBe(120000);
    expect(r.state.customers).toEqual([]);
    expect(r.state.blenders).toEqual([idle()]);
    expect(r.state.timedOut).toBe(2);
    expect(r.state.coins).toBe(40);
  });

  it('a whole level ends exactly once at 120 s; later steps change nothing', () => {
    const rng = mulberry32(5);
    const r = run(createSim(C1), 125000, rng);
    expect(r.events.filter((e) => e.type === 'ended')).toHaveLength(1);
    expect(r.events.at(-1)).toEqual({ type: 'ended' });
    expect(r.events.filter((e) => e.type === 'spawned').length).toBeGreaterThan(5);
    expect(r.state.status).toBe('ended');
    expect(r.state.timeMs).toBe(120000);
    expect(r.state.customers).toEqual([]);
    expect(r.state.blenders).toEqual([idle()]);

    const again = step(r.state, 100, rng);
    expect(again.state).toBe(r.state);
    expect(again.events).toEqual([]);
  });

  it('rejects every action once ended', () => {
    const s = state({ status: 'ended', customers: [customer({ id: 1 })], blenders: [jar('banana'), ready('banana', 'milk')] }, C2);
    for (const r of [addIngredient(s, 'milk'), blend(s), trash(s), selectBlender(s, 1), serve(s, 1)]) {
      expect(r).toEqual(no('ended'));
    }
  });
});

describe('addIngredient', () => {
  it('appends to the active jar, repeats allowed, up to the 4th item', () => {
    const r = ok(addIngredient(state({ blenders: [jar('banana')] }), 'banana'));
    expect(r.state.blenders[0]).toEqual(jar('banana', 'banana'));
    expect(r.events).toEqual([{ type: 'added', blender: 0, ingredient: 'banana' }]);

    const fourth = ok(addIngredient(state({ blenders: [jar('banana', 'banana', 'milk')] }), 'ice'));
    expect(fourth.state.blenders[0]).toEqual(jar('banana', 'banana', 'milk', 'ice'));
  });
});

describe('blend', () => {
  it('blends the active jar for config.blendMs', () => {
    const r = ok(blend(state({ timeMs: 3000, blenders: [jar('mango')] }, { ...C1, blendMs: 800 })));
    expect(r.state.blenders[0]).toEqual(blending(3800, 'mango'));
    expect(r.state.activeBlender).toBe(0);
    expect(r.events).toEqual([{ type: 'blendStarted', blender: 0 }]);
  });
});

describe('trash', () => {
  it('empties an idle jar that has items', () => {
    const r = ok(trash(state({ blenders: [jar('banana', 'ice')] })));
    expect(r.state.blenders).toEqual([idle()]);
    expect(r.events).toEqual([{ type: 'trashed', blender: 0 }]);
  });

  it('empties a ready jar', () => {
    const r = ok(trash(state({ blenders: [ready('banana', 'ice')] })));
    expect(r.state.blenders).toEqual([idle()]);
  });
});

describe('selectBlender', () => {
  it('selects another blender', () => {
    const r = ok(selectBlender(state({}, C2), 1));
    expect(r.state.activeBlender).toBe(1);
    expect(r.events).toEqual([]);
  });
});

describe('rejected actions', () => {
  it('addIngredient: not_owned, busy, jar_ready, jar_full', () => {
    expect(addIngredient(state(), 'kiwi')).toEqual(no('not_owned'));
    expect(addIngredient(state({ blenders: [blending(1500, 'banana')] }), 'mango')).toEqual(no('busy'));
    expect(addIngredient(state({ blenders: [ready('banana', 'milk')] }), 'mango')).toEqual(no('jar_ready'));
    expect(addIngredient(state({ blenders: [jar('banana', 'banana', 'milk', 'ice')] }), 'mango')).toEqual(no('jar_full'));
  });

  it('addIngredient checks ownership before the jar', () => {
    expect(addIngredient(state({ blenders: [blending(1500, 'banana')] }), 'kiwi')).toEqual(no('not_owned'));
  });

  it('blend: busy, jar_ready, empty', () => {
    expect(blend(state({ blenders: [blending(1500, 'banana')] }))).toEqual(no('busy'));
    expect(blend(state({ blenders: [ready('banana')] }))).toEqual(no('jar_ready'));
    expect(blend(state())).toEqual(no('empty'));
  });

  it('trash: busy, empty', () => {
    expect(trash(state({ blenders: [blending(1500, 'banana')] }))).toEqual(no('busy'));
    expect(trash(state())).toEqual(no('empty'));
  });

  it('serve: not_ready without a ready jar, no_customer for unknown or leaving customers', () => {
    const waiting = customer({ id: 1 });
    expect(serve(state({ customers: [waiting] }), 1)).toEqual(no('not_ready'));
    expect(serve(state({ customers: [waiting], blenders: [blending(1500, 'banana', 'milk')] }), 1)).toEqual(no('not_ready'));
    expect(serve(state({ customers: [waiting], blenders: [ready('banana', 'milk')] }), 2)).toEqual(no('no_customer'));
    const leaving = customer({ id: 1, phase: 'leaving', mood: 'wrong', leaveAtMs: 800 });
    expect(serve(state({ customers: [leaving], blenders: [ready('banana', 'milk')] }), 1)).toEqual(no('no_customer'));
    expect(serve(state(), 1)).toEqual(no('no_customer'));
  });

  it('selectBlender: no_blender unless an integer index of an existing blender', () => {
    for (const i of [1, -1, 0.5, Number.NaN, Number.POSITIVE_INFINITY]) expect(selectBlender(state(), i)).toEqual(no('no_blender'));
    for (const i of [2, -1, 1.5]) expect(selectBlender(state({}, C2), i)).toEqual(no('no_blender'));
  });
});

describe('serve', () => {
  const regular = customer({ id: 4, seat: 1, rank: 'regular', order: ['banana', 'milk'], patienceMs: 30000, leftMs: 15000 });

  it('a correct order pays pay + tip and empties the jar', () => {
    const s = state({ timeMs: 5000, coins: 10, tips: 3, customers: [regular], blenders: [ready('milk', 'banana')] });
    const r = ok(serve(s, 4));
    expect(r.events).toEqual([{ type: 'served', customerId: 4, pay: 7, tip: 1 }]);
    expect(r.state).toMatchObject({ coins: 18, tips: 4, served: 1, wrong: 0, timedOut: 0 });
    expect(r.state.customers).toEqual([{ ...regular, phase: 'leaving', mood: 'served', paid: 8, leaveAtMs: 5800 }]);
    expect(r.state.blenders).toEqual([idle()]);
  });

  it('still serves with 50 ms of patience left, and the next step does not time that customer out', () => {
    const s = state({ customers: [{ ...regular, leftMs: 50 }], blenders: [ready('banana', 'milk')] });
    const r = ok(serve(s, 4));
    expect(r.state.coins).toBe(7);
    expect(r.state.customers[0]).toMatchObject({ phase: 'leaving', mood: 'served', paid: 7 });

    const after = step(r.state, 100, mulberry32(1));
    expect(after.events).toEqual([]);
    expect(after.state.customers[0]).toMatchObject({ phase: 'leaving', mood: 'served', paid: 7 });
    expect(after.state.timedOut).toBe(0);
  });

  it('a wrong order pays nothing, counts a wrong, and still empties the jar', () => {
    const s = state({ timeMs: 5000, coins: 10, customers: [regular], blenders: [ready('banana', 'banana')] });
    const r = ok(serve(s, 4));
    expect(r.events).toEqual([{ type: 'wrong', customerId: 4 }]);
    expect(r.state).toMatchObject({ coins: 10, tips: 0, served: 0, wrong: 1 });
    expect(r.state.customers).toEqual([{ ...regular, phase: 'leaving', mood: 'wrong', paid: 0, leaveAtMs: 5800 }]);
    expect(r.state.blenders).toEqual([idle()]);
  });
});

describe('two blenders', () => {
  it('blend moves the selection to the other blender when it is idle and empty', () => {
    const r = ok(blend(state({ blenders: [jar('banana'), idle()] }, C2)));
    expect(r.state.activeBlender).toBe(1);
    expect(r.state.blenders[0]!.status).toBe('blending');
    expect(r.events).toEqual([{ type: 'blendStarted', blender: 0 }]);
  });

  it('blend keeps the selection when the other jar is in use', () => {
    expect(ok(blend(state({ blenders: [jar('banana'), jar('milk')] }, C2))).state.activeBlender).toBe(0);
    expect(ok(blend(state({ blenders: [jar('banana'), ready('milk')] }, C2))).state.activeBlender).toBe(0);
  });

  it('blend on blender 1 moves the selection back to an empty blender 0', () => {
    const r = ok(blend(state({ activeBlender: 1, blenders: [idle(), jar('mango')] }, C2)));
    expect(r.state.activeBlender).toBe(0);
    expect(r.events).toEqual([{ type: 'blendStarted', blender: 1 }]);
  });

  it('adds and trash work on the selected blender', () => {
    const added = ok(addIngredient(state({ activeBlender: 1 }, C2), 'mango'));
    expect(added.state.blenders).toEqual([idle(), jar('mango')]);
    expect(added.events).toEqual([{ type: 'added', blender: 1, ingredient: 'mango' }]);

    const trashed = ok(trash(state({ activeBlender: 1, blenders: [ready('banana'), jar('mango')] }, C2)));
    expect(trashed.state.blenders).toEqual([ready('banana'), idle()]);
    expect(trashed.events).toEqual([{ type: 'trashed', blender: 1 }]);
  });

  it('serve uses the selected blender when it is ready', () => {
    const s = state({ activeBlender: 1, customers: [customer({ id: 2 })], blenders: [ready('banana', 'banana'), ready('banana', 'milk')] }, C2);
    const r = ok(serve(s, 2));
    expect(r.events).toEqual([{ type: 'served', customerId: 2, pay: 7, tip: 3 }]);
    expect(r.state.blenders).toEqual([ready('banana', 'banana'), idle()]);
  });

  it('serve falls back to the lowest-numbered ready blender', () => {
    const s = state({ activeBlender: 1, customers: [customer({ id: 2 })], blenders: [ready('milk', 'banana'), jar('mango')] }, C2);
    const r = ok(serve(s, 2));
    expect(r.events).toEqual([{ type: 'served', customerId: 2, pay: 7, tip: 3 }]);
    expect(r.state.blenders).toEqual([idle(), jar('mango')]);
    expect(r.state.activeBlender).toBe(1);
  });

  it('serve prefers the other ready jar when it matches and the selected one does not, leaving the selected jar alone', () => {
    for (const active of [0, 1]) {
      const wrongJar = ready('mango', 'ice');
      const rightJar = ready('milk', 'banana');
      const blenders = active === 0 ? [wrongJar, rightJar] : [rightJar, wrongJar];
      const s = state({ activeBlender: active, customers: [customer({ id: 2 })], blenders }, C2);
      const r = ok(serve(s, 2));
      expect(r.events).toEqual([{ type: 'served', customerId: 2, pay: 7, tip: 3 }]);
      expect(r.state.blenders[active]).toEqual(wrongJar);
      expect(r.state.blenders[1 - active]).toEqual(idle());
      expect(r.state).toMatchObject({ activeBlender: active, served: 1, wrong: 0, coins: 10 });
    }
  });

  it('serve uses the selected jar when both ready jars match', () => {
    for (const active of [0, 1]) {
      const s = state({ activeBlender: active, customers: [customer({ id: 2 })], blenders: [ready('banana', 'milk'), ready('milk', 'banana')] }, C2);
      const r = ok(serve(s, 2));
      expect(r.events).toEqual([{ type: 'served', customerId: 2, pay: 7, tip: 3 }]);
      expect(r.state.blenders[active]).toEqual(idle());
      expect(r.state.blenders[1 - active]!.status).toBe('ready');
    }
  });

  it('serve with no matching ready jar serves the selected one as a wrong order (else the lowest-numbered ready one)', () => {
    const selected = ok(serve(state({ activeBlender: 1, customers: [customer({ id: 2 })], blenders: [ready('mango'), ready('ice')] }, C2), 2));
    expect(selected.events).toEqual([{ type: 'wrong', customerId: 2 }]);
    expect(selected.state.blenders).toEqual([ready('mango'), idle()]);

    const lowest = ok(serve(state({ activeBlender: 1, customers: [customer({ id: 2 })], blenders: [ready('mango'), jar('banana', 'milk')] }, C2), 2));
    expect(lowest.events).toEqual([{ type: 'wrong', customerId: 2 }]);
    expect(lowest.state.blenders).toEqual([idle(), jar('banana', 'milk')]);
  });

  it('a matching jar that is still blending or being filled does not count', () => {
    for (const other of [blending(1500, 'banana', 'milk'), jar('banana', 'milk')]) {
      const r = ok(serve(state({ activeBlender: 0, customers: [customer({ id: 2 })], blenders: [ready('mango'), other] }, C2), 2));
      expect(r.events).toEqual([{ type: 'wrong', customerId: 2 }]);
      expect(r.state.blenders).toEqual([idle(), other]);
    }
  });
});

describe('purity', () => {
  function deepFreeze<T>(value: T): T {
    if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.freeze(value);
      for (const v of Object.values(value)) deepFreeze(v);
    }
    return value;
  }
  const cfg = (): SimConfig => structuredClone({ ...C2, level: L3 });

  const cases: [string, () => SimState, (s: SimState) => SimResult | ActionResult][] = [
    ['step: blend done, timeout, removal and spawn', () => state({
      timeMs: 900, nextSpawnMs: 1000, nextId: 5,
      customers: [
        customer({ id: 3, seat: 0, leftMs: 100 }),
        customer({ id: 4, seat: 1, phase: 'leaving', mood: 'served', leaveAtMs: 1000, paid: 8 }),
      ],
      blenders: [blending(1000, 'banana'), jar('milk')],
    }, cfg()), (s) => step(s, 100, mulberry32(1))],
    ['step: level end', () => state({
      timeMs: 119900, customers: [customer()], blenders: [blending(125000, 'banana'), ready('milk')],
    }, cfg()), (s) => step(s, 100, mulberry32(1))],
    ['addIngredient', () => state({ blenders: [jar('banana'), idle()] }, cfg()), (s) => addIngredient(s, 'milk')],
    ['blend', () => state({ blenders: [jar('banana'), idle()] }, cfg()), (s) => blend(s)],
    ['trash', () => state({ blenders: [ready('banana'), idle()] }, cfg()), (s) => trash(s)],
    ['selectBlender', () => state({}, cfg()), (s) => selectBlender(s, 1)],
    ['serve (right)', () => state({ customers: [customer({ id: 4 })], blenders: [ready('milk', 'banana'), idle()] }, cfg()), (s) => serve(s, 4)],
    ['serve (wrong)', () => state({ customers: [customer({ id: 4 })], blenders: [ready('banana'), idle()] }, cfg()), (s) => serve(s, 4)],
    ['serve (the other ready jar matches)', () => state({ customers: [customer({ id: 4 })], blenders: [ready('banana'), ready('milk', 'banana')] }, cfg()), (s) => serve(s, 4)],
  ];

  it.each(cases)('%s leaves its frozen input untouched', (_name, make, act) => {
    const s = make();
    const before = structuredClone(s);
    deepFreeze(s);
    const r = act(s);
    if ('ok' in r) expect(r.ok).toBe(true);
    else expect(r.events.length).toBeGreaterThan(0);
    expect(s).toEqual(before);
  });

  it('generateOrder and orderMatches leave their frozen arrays untouched', () => {
    const owned = deepFreeze<IngredientId[]>(['ice', 'banana', 'milk']);
    const level = deepFreeze(structuredClone(LEVELS[14]!));
    for (let seed = 1; seed <= 20; seed++) generateOrder(level, owned, mulberry32(seed));
    expect(owned).toEqual(['ice', 'banana', 'milk']);
    const order = deepFreeze<IngredientId[]>(['milk', 'banana']);
    const items = deepFreeze<IngredientId[]>(['banana', 'milk']);
    expect(orderMatches(order, items)).toBe(true);
    expect(order).toEqual(['milk', 'banana']);
  });
});
