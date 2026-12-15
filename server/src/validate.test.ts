import { describe, expect, it } from 'vitest';
import { bearerToken, cleanName } from './validate';

describe('cleanName', () => {
  it('cases', () => {
    expect(cleanName('  มะม่วง ')).toBe('มะม่วง');
    expect(cleanName('a'.repeat(16))).toBe('a'.repeat(16));
    expect(cleanName('a'.repeat(17))).toBeNull();
    expect(cleanName('​​')).toBeNull();
    expect(cleanName('a\nb')).toBeNull();
    expect(cleanName(123)).toBeNull();
    expect(cleanName('')).toBeNull();
    const fam = '👨‍👩‍👧‍👦';
    expect(cleanName(fam + 'x'.repeat(9))).not.toBeNull();
  });
  it('rejects bidi controls, keeps emoji ZWJ sequences', () => {
    const BIDI = ['\u200E', '\u200F', '\u202A', '\u202B', '\u202C', '\u202D', '\u202E', '\u2066', '\u2067', '\u2068', '\u2069'];
    for (const c of BIDI) {
      expect(cleanName(`${c}abc 123`), `U+${c.codePointAt(0)!.toString(16)}`).toBeNull();
      expect(cleanName(`มะ${c}ม่วง`)).toBeNull();
      expect(cleanName(`มะม่วง${c}`)).toBeNull();
    }
    expect(cleanName('👩‍🍳 เชฟ')).toBe('👩‍🍳 เชฟ');
    expect(cleanName('🏳️‍🌈x')).toBe('🏳️‍🌈x');
  });
});
describe('bearerToken', () => {
  it('cases', () => {
    const t = 'a'.repeat(64);
    expect(bearerToken(`Bearer ${t}`)).toBe(t);
    expect(bearerToken('Bearer abc')).toBeNull();
    expect(bearerToken(undefined)).toBeNull();
  });
});
