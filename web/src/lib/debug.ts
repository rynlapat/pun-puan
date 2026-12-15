import type { SimState } from '@pun-puan/shared';
import type { RenderInfo } from '../scene/types';

export interface DebugHooks {
  state: () => SimState | null;
  renderInfo: () => RenderInfo | null;
  setTimeScale: (n: number) => void;
}

export function seedFrom(search: string, nowMs: number): number {
  const raw = new URLSearchParams(search).get('seed');
  if (raw !== null && /^-?\d{1,15}$/.test(raw)) return Number(raw);
  return nowMs % 2147483647;
}

export function installDebug(search: string, hooks: DebugHooks, target: object = window): boolean {
  if (new URLSearchParams(search).get('debug') !== '1') return false;
  (target as { __pp?: DebugHooks }).__pp = hooks;
  return true;
}
