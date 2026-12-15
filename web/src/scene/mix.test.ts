import { describe, expect, it } from 'vitest';
import { mixColor, orderChips } from './mix';

describe('mixColor', () => {
  it('returns the ingredient colour for one item, lowercase', () => {
    expect(mixColor(['banana'])).toBe('#f4d35e');
  });

  it('averages the sRGB channels and rounds', () => {
    expect(mixColor(['strawberry', 'milk'])).toBe('#ef9799');
    expect(mixColor(['milk', 'strawberry'])).toBe('#ef9799');
  });

  it('is white for an empty jar', () => {
    expect(mixColor([])).toBe('#ffffff');
  });

  it('weighs duplicates', () => {
    expect(mixColor(['banana', 'banana'])).toBe('#f4d35e');
    expect(mixColor(['blueberry', 'blueberry', 'milk'])).not.toBe(mixColor(['blueberry', 'milk']));
  });
});

describe('orderChips', () => {
  it('counts each distinct item once, in the order given', () => {
    expect(orderChips(['mango', 'mango', 'ice'])).toEqual([['mango', 2], ['ice', 1]]);
    expect(orderChips(['banana', 'milk'])).toEqual([['banana', 1], ['milk', 1]]);
    expect(orderChips([])).toEqual([]);
  });
});
