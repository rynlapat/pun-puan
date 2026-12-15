import type { IngredientId, LevelDef, RankId } from './catalogue';
export type Rng = () => number;
export interface SimConfig {
  level: LevelDef; ingredients: readonly IngredientId[];
  blendMs: number; blenders: 1 | 2; patienceBonus: number;
}
export interface Customer {
  id: number; seat: number; rank: RankId;
  order: readonly IngredientId[];
  arrivedAtMs: number; patienceMs: number; leftMs: number;
  phase: 'waiting' | 'leaving'; mood: 'served' | 'wrong' | 'timeout' | null;
  leaveAtMs: number | null; paid: number;
  look: number;
}
export type BlenderStatus = 'idle' | 'blending' | 'ready';
export interface Blender { items: readonly IngredientId[]; status: BlenderStatus; doneAtMs: number | null }
export interface SimState {
  config: SimConfig; timeMs: number; status: 'playing' | 'ended';
  customers: readonly Customer[]; blenders: readonly Blender[]; activeBlender: number;
  nextSpawnMs: number; nextId: number;
  coins: number; tips: number; served: number; wrong: number; timedOut: number;
}
export type SimEvent =
  | { type: 'spawned'; customerId: number }
  | { type: 'added'; blender: number; ingredient: IngredientId }
  | { type: 'blendStarted'; blender: number }
  | { type: 'blendDone'; blender: number }
  | { type: 'trashed'; blender: number }
  | { type: 'served'; customerId: number; pay: number; tip: number }
  | { type: 'wrong'; customerId: number }
  | { type: 'timeout'; customerId: number }
  | { type: 'ended' };
export type RejectReason = 'ended' | 'not_owned' | 'jar_full' | 'busy' | 'jar_ready' | 'empty' | 'not_ready' | 'no_customer' | 'no_blender';
export interface SimResult { state: SimState; events: SimEvent[] }
export type ActionResult = ({ ok: true } & SimResult) | { ok: false; reason: RejectReason };
