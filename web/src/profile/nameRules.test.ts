import { describe, expect, it } from 'vitest';
import { nameLength, validName } from './nameRules';

describe('validName', () => {
  it('trims spaces around the name', () => {
    expect(validName(' ก ')).toBe('ก');
    expect(validName('  น้องมะม่วง\t')).toBe('น้องมะม่วง');
  });

  it('accepts 1 to 16 code points', () => {
    expect(validName('a')).toBe('a');
    expect(validName('ก'.repeat(16))).toBe('ก'.repeat(16));
    expect(validName('น้องมะม่วง')).toBe('น้องมะม่วง');
  });

  it('rejects 17 code points', () => {
    expect(validName('ก'.repeat(17))).toBeNull();
    expect(validName('น้องมะม่วงหวานฉ่ำ')).toBeNull();
  });

  it('counts emoji as code points, not UTF-16 units', () => {
    expect(validName('🥭'.repeat(16))).toBe('🥭'.repeat(16));
    expect(validName('🥭'.repeat(17))).toBeNull();
  });

  it('rejects empty, blank and invisible-only names', () => {
    expect(validName('')).toBeNull();
    expect(validName('   ')).toBeNull();
    expect(validName('​')).toBeNull();
    expect(validName(' ​‍﻿ ')).toBeNull();
  });

  it('rejects control characters and line separators', () => {
    expect(validName('มะ\nม่วง')).toBeNull();
    expect(validName('มะ\u0000ม่วง')).toBeNull();
    expect(validName('มะ ม่วง')).toBeNull();
  });

  it('keeps emoji ZWJ sequences', () => {
    expect(validName('👩‍🍳 เชฟ')).toBe('👩‍🍳 เชฟ');
    expect(validName('🏳️‍🌈x')).toBe('🏳️‍🌈x');
  });

  it('rejects bidi controls that could show a name reversed or spoofed', () => {
    const BIDI = ['\u200E', '\u200F', '\u202A', '\u202B', '\u202C', '\u202D', '\u202E', '\u2066', '\u2067', '\u2068', '\u2069'];
    for (const c of BIDI) {
      expect(validName(`${c}abc 123`), `U+${c.codePointAt(0)!.toString(16)}`).toBeNull();
      expect(validName(`มะ${c}ม่วง`)).toBeNull();
      expect(validName(`มะม่วง${c}`)).toBeNull();
    }
  });

  it('rejects absurdly long input before counting', () => {
    expect(validName('ก'.repeat(401))).toBeNull();
  });
});

describe('nameLength', () => {
  it('counts code points of the trimmed name', () => {
    expect(nameLength('')).toBe(0);
    expect(nameLength('  ก  ')).toBe(1);
    expect(nameLength('น้องมะม่วง')).toBe(10);
    expect(nameLength('🥭🥭')).toBe(2);
  });
});
