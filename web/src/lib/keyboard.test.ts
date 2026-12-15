import { INGREDIENTS, type IngredientId } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import { keyToCommand, normalizeKey } from './keyboard';

const STARTERS: IngredientId[] = ['banana', 'strawberry', 'mango', 'milk', 'ice'];
const ALL: IngredientId[] = INGREDIENTS.map((i) => i.id);

describe('keyToCommand', () => {
  it('maps the number row to the owned ingredients in bar order', () => {
    expect(keyToCommand({ key: '1' }, STARTERS)).toEqual({ type: 'ingredient', id: 'banana' });
    expect(keyToCommand({ key: '5' }, STARTERS)).toEqual({ type: 'ingredient', id: 'ice' });
    expect(keyToCommand({ key: '0' }, ALL)).toEqual({ type: 'ingredient', id: 'coconut' });
  });

  it('returns null for an ingredient slot the player does not own', () => {
    expect(keyToCommand({ key: '6' }, STARTERS)).toBeNull();
    expect(keyToCommand({ key: 'q' }, STARTERS)).toBeNull();
  });

  it('is case-insensitive: Q is the 11th ingredient (yogurt) when all 15 are owned', () => {
    expect(keyToCommand({ key: 'Q' }, ALL)).toEqual({ type: 'ingredient', id: 'yogurt' });
    expect(keyToCommand({ key: 't' }, ALL)).toEqual({ type: 'ingredient', id: 'honey' });
  });

  it('maps A S D F to the seats', () => {
    expect(keyToCommand({ key: 'a' }, STARTERS)).toEqual({ type: 'serveSeat', seat: 0 });
    expect(keyToCommand({ key: 'S' }, STARTERS)).toEqual({ type: 'serveSeat', seat: 1 });
    expect(keyToCommand({ key: 'f' }, STARTERS)).toEqual({ type: 'serveSeat', seat: 3 });
  });

  it('maps Space, Backspace/Delete, Tab and Escape', () => {
    expect(keyToCommand({ key: ' ' }, STARTERS)).toEqual({ type: 'blend' });
    expect(keyToCommand({ key: 'Backspace' }, STARTERS)).toEqual({ type: 'trash' });
    expect(keyToCommand({ key: 'Delete' }, STARTERS)).toEqual({ type: 'trash' });
    expect(keyToCommand({ key: 'Tab' }, STARTERS)).toEqual({ type: 'switchBlender' });
    expect(keyToCommand({ key: 'Escape' }, STARTERS)).toEqual({ type: 'pause' });
  });

  it('ignores keys typed into form fields', () => {
    expect(keyToCommand({ key: '1', targetTag: 'INPUT' }, STARTERS)).toBeNull();
    expect(keyToCommand({ key: ' ', targetTag: 'TEXTAREA' }, STARTERS)).toBeNull();
    expect(keyToCommand({ key: 'Escape', targetTag: 'SELECT' }, STARTERS)).toBeNull();
    expect(keyToCommand({ key: '1', targetTag: 'BUTTON' }, STARTERS)).toEqual({ type: 'ingredient', id: 'banana' });
  });

  it('returns null for keys with no meaning', () => {
    for (const key of ['Enter', 'g', 'ArrowLeft', 'Shift', 'F5', '']) expect(keyToCommand({ key }, ALL)).toBeNull();
  });
});

describe('normalizeKey (Thai keyboard layout)', () => {
  it('uses the physical key when the typed character is not a game key', () => {
    expect(normalizeKey('ๅ', 'Digit1')).toBe('1');
    expect(normalizeKey('/', 'Digit2')).toBe('2');
    expect(normalizeKey('-', 'Digit3')).toBe('3');
    expect(normalizeKey('จ', 'Digit0')).toBe('0');
    expect(normalizeKey('ๆ', 'KeyQ')).toBe('q');
    expect(normalizeKey('ฟ', 'KeyA')).toBe('a');
    expect(normalizeKey('ด', 'KeyF')).toBe('f');
    expect(normalizeKey('&', 'Digit1')).toBe('1');
  });

  it('trusts game keys and named keys as typed', () => {
    expect(normalizeKey('q', 'KeyA')).toBe('q');
    expect(normalizeKey('A', 'KeyQ')).toBe('A');
    expect(normalizeKey(' ', 'Space')).toBe(' ');
    expect(normalizeKey('Tab', 'Tab')).toBe('Tab');
    expect(normalizeKey('Escape', 'Escape')).toBe('Escape');
    expect(normalizeKey('ๅ', undefined)).toBe('ๅ');
    expect(normalizeKey('ๅ', 'IntlBackslash')).toBe('ๅ');
  });

  it('so Thai-layout presses of 1 and 2 add banana and strawberry', () => {
    expect(keyToCommand({ key: normalizeKey('ๅ', 'Digit1') }, STARTERS)).toEqual({ type: 'ingredient', id: 'banana' });
    expect(keyToCommand({ key: normalizeKey('/', 'Digit2') }, STARTERS)).toEqual({ type: 'ingredient', id: 'strawberry' });
  });
});
