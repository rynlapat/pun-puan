import {
  INGREDIENTS, LEVELS, STARTER_ITEMS,
  type Blender, type Customer, type IngredientId, type LevelDef, type Profile, type RunRes, type SimState,
} from '@pun-puan/shared';

export const STARTER_INGREDIENTS: readonly IngredientId[] = INGREDIENTS.filter((i) => i.starter).map((i) => i.id);
export const ALL_INGREDIENTS: readonly IngredientId[] = INGREDIENTS.map((i) => i.id);

export const jar = (items: IngredientId[] = [], status: Blender['status'] = 'idle', doneAtMs: number | null = null): Blender =>
  ({ items, status, doneAtMs });

export interface SimFixture {
  level?: LevelDef;
  ingredients?: readonly IngredientId[];
  blenders?: Blender[];
  activeBlender?: number;
  blendMs?: number;
  timeMs?: number;
  customers?: Customer[];
  coins?: number;
  tips?: number;
  served?: number;
  wrong?: number;
  timedOut?: number;
  status?: SimState['status'];
}

export function makeSim(f: SimFixture = {}): SimState {
  const blenders = f.blenders ?? [jar()];
  return {
    config: {
      level: f.level ?? LEVELS[0],
      ingredients: f.ingredients ?? STARTER_INGREDIENTS,
      blendMs: f.blendMs ?? 1500,
      blenders: blenders.length > 1 ? 2 : 1,
      patienceBonus: 0,
    },
    timeMs: f.timeMs ?? 0,
    status: f.status ?? 'playing',
    customers: f.customers ?? [],
    blenders,
    activeBlender: f.activeBlender ?? 0,
    nextSpawnMs: 1000,
    nextId: 1,
    coins: f.coins ?? 0,
    tips: f.tips ?? 0,
    served: f.served ?? 0,
    wrong: f.wrong ?? 0,
    timedOut: f.timedOut ?? 0,
  };
}

export function makeProfile(p: Partial<Profile> = {}): Profile {
  return {
    playerId: 'demo-player',
    name: 'น้องมะม่วง',
    flag: 'TH',
    coins: 0,
    shopPoints: 0,
    highestCleared: 0,
    stars: Array.from({ length: 15 }, () => 0),
    owned: [...STARTER_ITEMS],
    equippedSkin: 'cafe',
    equippedDecor: [],
    ...p,
  };
}

export function makeRun(r: Partial<RunRes> = {}): RunRes {
  return {
    acceptedCoins: 70,
    capped: false,
    stars: 2,
    passed: true,
    bestStars: 2,
    newlyUnlocked: null,
    profile: makeProfile(),
    ...r,
  };
}
