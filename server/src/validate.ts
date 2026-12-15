const MAX_NAME = 16;
const CONTROL = /[\p{Cc}\p{Zl}\p{Zp}]/u;
const BIDI = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/u;
const INVISIBLE = /[\p{Cf}\s]/gu;

export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string' || raw.length > 400) return null;
  const s = raw.trim();
  if (s.length === 0 || CONTROL.test(s) || BIDI.test(s) || s.replace(INVISIBLE, '') === '') return null;
  if (Array.from(s).length > MAX_NAME) return null;
  return s;
}

const TOKEN_RE = /^[0-9a-f]{64}$/;

export function bearerToken(header: unknown): string | null {
  if (typeof header !== 'string' || header.length > 200) return null;
  const m = /^Bearer ([^\s]+)$/i.exec(header);
  return m && TOKEN_RE.test(m[1]!) ? m[1]! : null;
}

export const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export const onlyKeys = (o: Record<string, unknown>, allowed: readonly string[]): boolean =>
  Object.keys(o).every((k) => allowed.includes(k));

export const intIn = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
