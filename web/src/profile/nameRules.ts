export const MAX_NAME = 16;
const CONTROL = /[\p{Cc}\p{Zl}\p{Zp}]/u;
const BIDI = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;
const INVISIBLE = /[\p{Cf}\s]/gu;

export function validName(raw: string): string | null {
  if (typeof raw !== 'string' || raw.length > 400) return null;
  const s = raw.trim();
  if (s.length === 0 || CONTROL.test(s) || BIDI.test(s) || s.replace(INVISIBLE, '') === '') return null;
  if (Array.from(s).length > MAX_NAME) return null;
  return s;
}

export const nameLength = (raw: string): number => Array.from(raw.trim()).length;
