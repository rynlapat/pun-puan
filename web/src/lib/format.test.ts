import { describe, expect, it } from 'vitest';
import { formatNumber, formatTime } from './format';

describe('formatTime', () => {
  it.each([
    [118000, '1:58'],
    [59001, '1:00'],
    [0, '0:00'],
    [-5, '0:00'],
    [1, '0:01'],
    [9000, '0:09'],
    [600000, '10:00'],
    [Number.NaN, '0:00'],
  ])('%s ms → %s', (ms, text) => {
    expect(formatTime(ms)).toBe(text);
  });
});

describe('formatNumber', () => {
  it('groups thousands with the Thai locale', () => {
    expect(formatNumber(0)).toBe('0');
    expect(formatNumber(85)).toBe('85');
    expect(formatNumber(1250)).toBe('1,250');
  });
});
