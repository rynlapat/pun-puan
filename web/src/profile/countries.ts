import { COUNTRY_CODES, DEFAULT_COUNTRY, flagEmoji, isCountry } from '@pun-puan/shared';

export interface CountryOption { code: string; nameTh: string; emoji: string }

const regionNames = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['th'], { type: 'region' }) : null;

export function countryName(code: string): string {
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
}

export const flagOf = (code: string): string => (isCountry(code) ? flagEmoji(code) : '');

let cached: readonly CountryOption[] | null = null;

function build(): readonly CountryOption[] {
  const all = COUNTRY_CODES.map((code) => ({ code, nameTh: countryName(code), emoji: flagEmoji(code) }));
  const first = all.filter((c) => c.code === DEFAULT_COUNTRY);
  const rest = all.filter((c) => c.code !== DEFAULT_COUNTRY).sort((a, b) => a.nameTh.localeCompare(b.nameTh, 'th'));
  return [...first, ...rest];
}

export function countryOptions(): CountryOption[] {
  cached ??= build();
  return [...cached];
}

export function bestMatch(q: string, list: readonly CountryOption[]): number {
  const s = q.trim();
  const upper = s.toUpperCase();
  const score = (c: CountryOption): number =>
    c.nameTh === s ? 0 : c.code === upper ? 1 : c.nameTh.startsWith(s) ? 2 : c.code.startsWith(upper) ? 3 : 4;
  let best = -1;
  let bestScore = Infinity;
  list.forEach((c, i) => {
    const sc = score(c);
    if (sc < bestScore) {
      best = i;
      bestScore = sc;
    }
  });
  return best;
}

export function searchCountries(q: string): CountryOption[] {
  const s = q.trim();
  if (s === '') return countryOptions();
  const upper = s.toUpperCase();
  return countryOptions().filter((c) => c.nameTh.includes(s) || c.code.startsWith(upper));
}
