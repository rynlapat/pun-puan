import { ingredient, type IngredientId } from '@pun-puan/shared';

const hex2 = (n: number): string => n.toString(16).padStart(2, '0');

export function mixColor(items: readonly IngredientId[]): string {
  if (items.length === 0) return '#ffffff';
  let r = 0;
  let g = 0;
  let b = 0;
  for (const id of items) {
    const c = parseInt(ingredient(id).color.slice(1), 16);
    r += (c >> 16) & 255;
    g += (c >> 8) & 255;
    b += c & 255;
  }
  const n = items.length;
  return `#${hex2(Math.round(r / n))}${hex2(Math.round(g / n))}${hex2(Math.round(b / n))}`;
}

export function orderChips(order: readonly IngredientId[]): [IngredientId, number][] {
  const counts = new Map<IngredientId, number>();
  for (const id of order) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts];
}
