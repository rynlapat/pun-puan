import { INGREDIENTS, RANKS, SIM, ingredient, rank as rankOf, type IngredientId, type LevelDef, type RankId } from '../catalogue';
import type {
  ActionResult, Blender, Customer, RejectReason, Rng, SimConfig, SimEvent, SimResult, SimState,
} from '../sim-types';

const CATALOGUE_INDEX: ReadonlyMap<IngredientId, number> = new Map(INGREDIENTS.map((ing, i) => [ing.id, i]));
const byCatalogue = (a: IngredientId, b: IngredientId): number => CATALOGUE_INDEX.get(a)! - CATALOGUE_INDEX.get(b)!;

const emptyBlender = (): Blender => ({ items: [], status: 'idle', doneAtMs: null });

export function pickRank(level: LevelDef, rng: Rng): RankId {
  const r = rng() * 100;
  let cumulative = 0;
  let last: RankId = RANKS[0]!.id;
  for (let i = 0; i < RANKS.length; i++) {
    const weight = level.rankWeights[i]!;
    if (!(weight > 0)) continue;
    cumulative += weight;
    last = RANKS[i]!.id;
    if (r < cumulative) return last;
  }
  return last;
}

export function generateOrder(level: LevelDef, owned: readonly IngredientId[], rng: Rng): IngredientId[] {
  const drawn = level.itemsMin + Math.floor(rng() * (level.itemsMax - level.itemsMin + 1));
  const n = Math.min(drawn, new Set(owned).size * SIM.maxCopies);
  const order: IngredientId[] = [];
  while (order.length < n) {
    const id = owned[Math.floor(rng() * owned.length)]!;
    if (order.filter((x) => x === id).length < SIM.maxCopies) order.push(id);
  }
  return order.sort(byCatalogue);
}

export function orderMatches(order: readonly IngredientId[], items: readonly IngredientId[]): boolean {
  if (order.length !== items.length) return false;
  const a = [...order].sort();
  const b = [...items].sort();
  return a.every((id, i) => id === b[i]);
}

export function patienceMsFor(rank: RankId, patienceBonus: number): number {
  return Math.round(rankOf(rank).patienceSec * 1000 * (1 + patienceBonus));
}

export function payFor(order: readonly IngredientId[], rank: RankId, leftMs: number, patienceMs: number): { pay: number; tip: number } {
  const base = order.reduce((sum, id) => sum + ingredient(id).value, 0);
  const pay = Math.round(base * rankOf(rank).payMult);
  const tip = Math.floor((pay * SIM.tipMax * leftMs) / patienceMs);
  return { pay, tip };
}

function seatsFree(customers: readonly Customer[], maxCustomers: number): number[] {
  const taken = new Set(customers.map((c) => c.seat));
  const free: number[] = [];
  for (let seat = 0; seat < maxCustomers; seat++) if (!taken.has(seat)) free.push(seat);
  return free;
}

export function freeSeats(s: SimState): number[] {
  return seatsFree(s.customers, s.config.level.maxCustomers);
}

export function createSim(config: SimConfig): SimState {
  return {
    config, timeMs: 0, status: 'playing', customers: [],
    blenders: Array.from({ length: config.blenders }, emptyBlender), activeBlender: 0,
    nextSpawnMs: SIM.firstSpawnMs, nextId: 1,
    coins: 0, tips: 0, served: 0, wrong: 0, timedOut: 0,
  };
}

export function step(s: SimState, dtMs: number, rng: Rng): SimResult {
  if (s.status === 'ended') return { state: s, events: [] };
  const dt = Number.isFinite(dtMs) && dtMs > 0 ? Math.min(dtMs, SIM.maxDtMs) : 0;
  const t = s.timeMs + dt;
  const { level } = s.config;
  const durationMs = level.durationSec * 1000;
  const events: SimEvent[] = [];

  const blenders = s.blenders.map((b, i): Blender => {
    if (b.status !== 'blending' || b.doneAtMs === null || b.doneAtMs > t) return b;
    events.push({ type: 'blendDone', blender: i });
    return { ...b, status: 'ready' };
  });

  let timedOut = s.timedOut;
  const customers: Customer[] = [];
  for (const c of s.customers) {
    let next = c;
    if (c.phase === 'waiting') {
      const leftMs = c.leftMs - dt;
      if (leftMs <= 0) {
        next = { ...c, leftMs: 0, phase: 'leaving', mood: 'timeout', leaveAtMs: t + SIM.leaveMs };
        timedOut++;
        events.push({ type: 'timeout', customerId: c.id });
      } else {
        next = { ...c, leftMs };
      }
    }
    if (next.phase === 'leaving' && next.leaveAtMs !== null && next.leaveAtMs <= t) continue;
    customers.push(next);
  }

  let { nextSpawnMs, nextId } = s;
  if (t < durationMs && t >= nextSpawnMs) {
    const free = seatsFree(customers, level.maxCustomers);
    if (free.length > 0) {
      const seat = free[Math.floor(rng() * free.length)]!;
      const rank = pickRank(level, rng);
      const order = generateOrder(level, s.config.ingredients, rng);
      const patienceMs = patienceMsFor(rank, s.config.patienceBonus);
      const look = rng();
      const id = nextId++;
      customers.push({
        id, seat, rank, order, arrivedAtMs: t, patienceMs, leftMs: patienceMs,
        phase: 'waiting', mood: null, leaveAtMs: null, paid: 0, look,
      });
      nextSpawnMs = t + level.spawnMinSec * 1000 + rng() * (level.spawnMaxSec - level.spawnMinSec) * 1000;
      events.push({ type: 'spawned', customerId: id });
    }
  }

  if (t >= durationMs) {
    events.push({ type: 'ended' });
    return {
      state: { ...s, timeMs: t, status: 'ended', customers: [], blenders: blenders.map(emptyBlender), timedOut, nextSpawnMs, nextId },
      events,
    };
  }
  return { state: { ...s, timeMs: t, customers, blenders, timedOut, nextSpawnMs, nextId }, events };
}

const rejected = (reason: RejectReason): ActionResult => ({ ok: false, reason });
const accepted = (state: SimState, events: SimEvent[]): ActionResult => ({ ok: true, state, events });
const withBlender = (blenders: readonly Blender[], i: number, b: Blender): Blender[] =>
  blenders.map((x, k) => (k === i ? b : x));
const withCustomer = (customers: readonly Customer[], c: Customer): Customer[] =>
  customers.map((x) => (x.id === c.id ? c : x));

export function addIngredient(s: SimState, id: IngredientId): ActionResult {
  if (s.status === 'ended') return rejected('ended');
  if (!s.config.ingredients.includes(id)) return rejected('not_owned');
  const i = s.activeBlender;
  const b = s.blenders[i]!;
  if (b.status === 'blending') return rejected('busy');
  if (b.status === 'ready') return rejected('jar_ready');
  if (b.items.length >= SIM.jarCapacity) return rejected('jar_full');
  const blenders = withBlender(s.blenders, i, { ...b, items: [...b.items, id] });
  return accepted({ ...s, blenders }, [{ type: 'added', blender: i, ingredient: id }]);
}

export function blend(s: SimState): ActionResult {
  if (s.status === 'ended') return rejected('ended');
  const i = s.activeBlender;
  const b = s.blenders[i]!;
  if (b.status === 'blending') return rejected('busy');
  if (b.status === 'ready') return rejected('jar_ready');
  if (b.items.length === 0) return rejected('empty');
  const blenders = withBlender(s.blenders, i, { ...b, status: 'blending', doneAtMs: s.timeMs + s.config.blendMs });
  const other = blenders.findIndex((x, k) => k !== i && x.status === 'idle' && x.items.length === 0);
  return accepted({ ...s, blenders, activeBlender: other === -1 ? i : other }, [{ type: 'blendStarted', blender: i }]);
}

export function trash(s: SimState): ActionResult {
  if (s.status === 'ended') return rejected('ended');
  const i = s.activeBlender;
  const b = s.blenders[i]!;
  if (b.status === 'blending') return rejected('busy');
  if (b.status === 'idle' && b.items.length === 0) return rejected('empty');
  return accepted({ ...s, blenders: withBlender(s.blenders, i, emptyBlender()) }, [{ type: 'trashed', blender: i }]);
}

export function selectBlender(s: SimState, index: number): ActionResult {
  if (s.status === 'ended') return rejected('ended');
  if (!Number.isInteger(index) || index < 0 || index >= s.blenders.length) return rejected('no_blender');
  return accepted({ ...s, activeBlender: index }, []);
}

export function serve(s: SimState, customerId: number): ActionResult {
  if (s.status === 'ended') return rejected('ended');
  const c = s.customers.find((x) => x.id === customerId);
  if (!c || c.phase !== 'waiting') return rejected('no_customer');
  const ready = s.blenders.flatMap((b, k) => (b.status === 'ready' ? [k] : []));
  if (ready.length === 0) return rejected('not_ready');
  const fallback = ready.includes(s.activeBlender) ? s.activeBlender : ready[0]!;
  const i = [fallback, ...ready.filter((k) => k !== fallback)].find((k) => orderMatches(c.order, s.blenders[k]!.items)) ?? fallback;
  const blenders = withBlender(s.blenders, i, emptyBlender());
  const leaveAtMs = s.timeMs + SIM.leaveMs;
  if (orderMatches(c.order, s.blenders[i]!.items)) {
    const { pay, tip } = payFor(c.order, c.rank, c.leftMs, c.patienceMs);
    const happy: Customer = { ...c, phase: 'leaving', mood: 'served', leaveAtMs, paid: pay + tip };
    return accepted(
      { ...s, blenders, customers: withCustomer(s.customers, happy), coins: s.coins + pay + tip, tips: s.tips + tip, served: s.served + 1 },
      [{ type: 'served', customerId: c.id, pay, tip }],
    );
  }
  const upset: Customer = { ...c, phase: 'leaving', mood: 'wrong', leaveAtMs };
  return accepted(
    { ...s, blenders, customers: withCustomer(s.customers, upset), wrong: s.wrong + 1 },
    [{ type: 'wrong', customerId: c.id }],
  );
}
