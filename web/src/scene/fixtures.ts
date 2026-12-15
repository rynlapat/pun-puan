import {
  INGREDIENTS, LEVELS, SIM, STARTER_ITEMS, rank,
  type Blender, type Customer, type IngredientId, type RankId, type SimConfig, type SimState,
} from '@pun-puan/shared';

export type FixtureName = 'busy' | 'leaving' | 'empty' | 'menu';
export const FIXTURES: readonly FixtureName[] = ['busy', 'leaving', 'empty', 'menu'];

const ALL: readonly IngredientId[] = INGREDIENTS.map((i) => i.id);
const STARTERS: readonly IngredientId[] = STARTER_ITEMS.flatMap((id) =>
  id.startsWith('ing:') ? [id.slice(4) as IngredientId] : [],
);
const NOW = 60_000;
const FAR = NOW + 3_600_000;

export function fixtureIngredients(name: FixtureName): readonly IngredientId[] {
  return name === 'busy' || name === 'leaving' ? ALL : STARTERS;
}

function config(blenders: 1 | 2, ingredients: readonly IngredientId[]): SimConfig {
  return { level: LEVELS[14]!, ingredients, blendMs: SIM.blendMsByTier[0], blenders, patienceBonus: 0 };
}

function waiting(id: number, seat: number, rankId: RankId, frac: number, order: IngredientId[], look: number): Customer {
  const patienceMs = rank(rankId).patienceSec * 1000;
  const leftMs = Math.round(patienceMs * frac);
  return {
    id, seat, rank: rankId, order, look,
    arrivedAtMs: NOW - (patienceMs - leftMs), patienceMs, leftMs,
    phase: 'waiting', mood: null, leaveAtMs: null, paid: 0,
  };
}

function leaving(c: Customer, mood: 'served' | 'timeout', paid: number): Customer {
  return { ...c, phase: 'leaving', mood, paid, leaveAtMs: FAR, leftMs: mood === 'timeout' ? 0 : c.leftMs };
}

const blender = (items: IngredientId[], status: Blender['status'], doneAtMs: number | null): Blender =>
  ({ items, status, doneAtMs });

function state(blenders: Blender[], count: 1 | 2, customers: Customer[], ingredients: readonly IngredientId[],
  extra: Partial<SimState> = {}): SimState {
  return {
    config: config(count, ingredients), timeMs: NOW, status: 'playing',
    customers, blenders: blenders.slice(0, count), activeBlender: 0,
    nextSpawnMs: NOW + 4000, nextId: 9,
    coins: 128, tips: 21, served: 6, wrong: 1, timedOut: 1,
    ...extra,
  };
}

export function fixture(name: FixtureName, blenders: 1 | 2): SimState | null {
  switch (name) {
    case 'busy':
      return state(
        [blender(['banana', 'strawberry', 'mango'], 'idle', null), blender(['mango', 'milk', 'ice'], 'ready', NOW - 1200)],
        blenders,
        [
          waiting(1, 0, 'student', 0.9, ['strawberry', 'strawberry', 'milk'], 0.12),
          waiting(2, 1, 'office', 0.6, ['mango', 'ice', 'pineapple', 'coconut'], 0.47),
          waiting(3, 2, 'vip', 0.3, ['blueberry', 'yogurt', 'honey'], 0.71),
          waiting(4, 3, 'celebrity', 0.1, ['kiwi', 'avocado', 'dragonfruit', 'passionfruit'], 0.9),
        ],
        ALL,
      );
    case 'leaving': {
      const cfg = config(blenders, ALL);
      return state(
        [blender(['strawberry', 'banana', 'milk', 'ice'], 'blending', NOW + Math.round(cfg.blendMs * 0.4)), blender(['kiwi'], 'idle', null)],
        blenders,
        [
          leaving(waiting(7, 0, 'regular', 0.55, ['banana', 'mango', 'milk'], 0.33), 'served', 24),
          leaving(waiting(8, 2, 'premium', 0, ['watermelon', 'watermelon', 'kiwi'], 0.58), 'timeout', 0),
        ],
        ALL,
        { activeBlender: blenders === 2 ? 1 : 0 },
      );
    }
    case 'empty':
      return state([blender([], 'idle', null), blender([], 'idle', null)], blenders, [], STARTERS, { coins: 0, served: 0, wrong: 0, timedOut: 0, tips: 0 });
    case 'menu':
      return null;
  }
}

export function liveFrame(base: SimState, tMs: number): SimState {
  const CYCLE = 7000;
  const t = Math.max(0, tMs);
  const loop = Math.floor(t / CYCLE);
  const c = t % CYCLE;
  const now = NOW + t;
  const start = now - c;
  const recipe: IngredientId[] = ['banana', 'strawberry', 'milk'];
  const added = recipe.filter((_, i) => c >= 700 + i * 400);
  let b0: Blender;
  if (c < 2100) b0 = blender(added, 'idle', null);
  else if (c < 3600) b0 = blender(recipe, 'blending', start + 3600);
  else if (c < 4300) b0 = blender(recipe, 'ready', start + 3600);
  else b0 = blender([], 'idle', null);

  const customers: Customer[] = [];
  const student = waiting(100 + loop * 2, 0, 'student', 1, ['banana', 'strawberry', 'milk'], 0.12);
  const studentPatience = student.patienceMs;
  if (c < 4300) customers.push({ ...student, arrivedAtMs: start, leftMs: studentPatience - c });
  else if (c < 5100) customers.push({ ...student, arrivedAtMs: start, leftMs: studentPatience - 4300, phase: 'leaving', mood: 'served', paid: 18, leaveAtMs: start + 5100 });
  const vip = { ...waiting(101 + loop * 2, 2, 'vip', 1, ['blueberry', 'yogurt', 'honey'], 0.71), patienceMs: 5000, arrivedAtMs: start + 1000 };
  if (c >= 1000 && c < 6000) customers.push({ ...vip, leftMs: 5000 - (c - 1000) });
  else if (c >= 6000 && c < 6800) customers.push({ ...vip, leftMs: 0, phase: 'leaving', mood: 'timeout', leaveAtMs: start + 6800 });

  const second = base.blenders[1] ?? blender([], 'idle', null);
  return {
    ...base,
    timeMs: now,
    customers,
    blenders: [b0, second].slice(0, base.config.blenders),
    activeBlender: base.config.blenders === 2 && c >= 2100 && c < 4300 ? 1 : 0,
    nextId: 102 + loop * 2,
  };
}
