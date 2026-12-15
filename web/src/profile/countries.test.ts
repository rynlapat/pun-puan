import { COUNTRY_CODES, flagEmoji } from '@pun-puan/shared';
import { describe, expect, it } from 'vitest';
import { bestMatch, countryName, countryOptions, searchCountries } from './countries';

const codes = (list: { code: string }[]) => list.map((c) => c.code);

describe('countryOptions', () => {
  it('lists all 249 ISO codes once, Thailand first', () => {
    const opts = countryOptions();
    expect(opts).toHaveLength(249);
    expect(opts[0].code).toBe('TH');
    expect(new Set(codes(opts))).toEqual(new Set(COUNTRY_CODES));
  });

  it('sorts everything after Thailand by Thai name', () => {
    const rest = countryOptions().slice(1);
    for (let i = 1; i < rest.length; i++) {
      expect(rest[i - 1].nameTh.localeCompare(rest[i].nameTh, 'th')).toBeLessThanOrEqual(0);
    }
  });

  it('carries the Thai name and the flag emoji', () => {
    const jp = countryOptions().find((c) => c.code === 'JP');
    expect(jp).toEqual({ code: 'JP', nameTh: 'ญี่ปุ่น', emoji: flagEmoji('JP') });
    expect(countryOptions()[0]).toEqual({ code: 'TH', nameTh: 'ไทย', emoji: '🇹🇭' });
  });

  it('returns a fresh array each call', () => {
    const a = countryOptions();
    a.length = 0;
    expect(countryOptions()).toHaveLength(249);
  });
});

describe('searchCountries', () => {
  it('finds Japan by part of its Thai name', () => {
    expect(codes(searchCountries('ญี่'))).toContain('JP');
  });

  it('finds Japan by its code, in any case', () => {
    expect(codes(searchCountries('jp'))).toContain('JP');
    expect(codes(searchCountries('JP'))).toContain('JP');
    expect(codes(searchCountries('j'))).toEqual(expect.arrayContaining(['JE', 'JM', 'JO', 'JP']));
  });

  it('returns everything for a blank query', () => {
    expect(searchCountries('')).toHaveLength(249);
    expect(searchCountries('   ')).toHaveLength(249);
  });

  it('trims the query and keeps the list order', () => {
    const found = codes(searchCountries('  ไทย '));
    expect(found[0]).toBe('TH');
    expect(found).toEqual(codes(countryOptions()).filter((c) => found.includes(c)));
  });

  it('returns nothing when nothing matches', () => {
    expect(searchCountries('ไม่มีประเทศนี้')).toEqual([]);
  });
});

describe('bestMatch', () => {
  const best = (q: string) => {
    const list = searchCountries(q);
    const i = bestMatch(q, list);
    return i < 0 ? null : list[i].code;
  };

  it('prefers an exact Thai name over a name that merely contains the query', () => {
    expect(codes(searchCountries('ลาว'))).toEqual(['MW', 'LA']);
    expect(best('ลาว')).toBe('LA');
  });

  it('prefers a name that starts with the query over one that only contains it', () => {
    const list = searchCountries('อา');
    expect(list[0].nameTh.startsWith('อา')).toBe(false);
    const picked = list[bestMatch('อา', list)];
    expect(picked.nameTh.startsWith('อา')).toBe(true);
    expect(list.findIndex((c) => c.nameTh.startsWith('อา'))).toBe(bestMatch('อา', list));
  });

  it('matches codes exactly, in any case', () => {
    expect(best('jp')).toBe('JP');
    expect(best('La')).toBe('LA');
    expect(best('ญี่')).toBe('JP');
  });

  it('falls back to the first match, and -1 when there is none', () => {
    expect(bestMatch('', searchCountries(''))).toBe(0);
    expect(bestMatch('ไม่มีประเทศนี้', [])).toBe(-1);
  });
});

describe('countryName', () => {
  it('gives the Thai name of a code', () => {
    expect(countryName('JP')).toBe('ญี่ปุ่น');
    expect(countryName('TH')).toBe('ไทย');
  });

  it('falls back to the code itself when there is no name', () => {
    expect(countryName('')).toBe('');
    expect(countryName('not a code')).toBe('not a code');
  });
});
