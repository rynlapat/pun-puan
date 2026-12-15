const KEY = 'pun-puan.identity.v1';
const TOKEN = /^[0-9a-f]{64}$/;

export interface Identity { playerId: string; token: string }

export function getIdentity(): Identity | null {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (typeof v !== 'object' || v === null) return null;
    const { playerId, token } = v as Record<string, unknown>;
    if (typeof playerId !== 'string' || playerId.length < 1 || playerId.length > 64) return null;
    if (typeof token !== 'string' || !TOKEN.test(token)) return null;
    return { playerId, token };
  } catch {
    return null;
  }
}

export function setIdentity(i: Identity): void {
  localStorage.setItem(KEY, JSON.stringify({ playerId: i.playerId, token: i.token }));
}

export function clearIdentity(): void {
  localStorage.removeItem(KEY);
}
