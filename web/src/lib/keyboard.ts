import type { IngredientId } from '@pun-puan/shared';
import { INGREDIENT_KEYS, SEAT_KEYS } from './hotkeys';

export type Command =
  | { type: 'ingredient'; id: IngredientId } | { type: 'serveSeat'; seat: number } | { type: 'blend' }
  | { type: 'trash' } | { type: 'switchBlender' } | { type: 'pause' };

const FORM_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
const INGREDIENT_INDEX = new Map<string, number>(INGREDIENT_KEYS.map((k, i) => [k, i]));
const SEAT_INDEX = new Map<string, number>(SEAT_KEYS.map((k, i) => [k, i]));

export function keyToCommand(e: { key: string; targetTag?: string }, ingredients: readonly IngredientId[]): Command | null {
  if (e.targetTag !== undefined && FORM_TAGS.has(e.targetTag.toUpperCase())) return null;
  switch (e.key) {
    case ' ':
      return { type: 'blend' };
    case 'Backspace':
    case 'Delete':
      return { type: 'trash' };
    case 'Tab':
      return { type: 'switchBlender' };
    case 'Escape':
      return { type: 'pause' };
  }
  const key = e.key.toLowerCase();
  const slot = INGREDIENT_INDEX.get(key);
  if (slot !== undefined) {
    const id = ingredients[slot];
    return id === undefined ? null : { type: 'ingredient', id };
  }
  const seat = SEAT_INDEX.get(key);
  return seat === undefined ? null : { type: 'serveSeat', seat };
}

export function normalizeKey(key: string, code: string | undefined): string {
  const lower = key.toLowerCase();
  if (INGREDIENT_INDEX.has(lower) || SEAT_INDEX.has(lower) || key.length !== 1 || !code) return key;
  const m = /^(?:Key([A-Z])|Digit([0-9]))$/.exec(code);
  return m ? (m[1] ?? m[2]!).toLowerCase() : key;
}
