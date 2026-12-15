import {
  ERROR_TH, isErrorCode,
  type BuyReq, type EquipReq, type ErrorCode, type ItemId, type LeaderboardRes, type NewPlayerReq,
  type NewPlayerRes, type ProfileRes, type RunReq, type RunRes, type UpdateMeReq,
} from '@pun-puan/shared';
import { getIdentity } from './identity';

export class ApiFail extends Error {
  constructor(readonly status: number, readonly code: ErrorCode | 'network', message: string) { super(message); }
}

const NO_BODY = Symbol('no body');
export const TIMEOUT_MS = 10_000;

let unauthorized: (() => void) | null = null;
export function onUnauthorized(handler: (() => void) | null): void {
  unauthorized = handler;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  const id = getIdentity();
  if (id) headers.authorization = `Bearer ${id.token}`;

  const offline = () => new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal });
  } catch {
    throw offline();
  }

  let data: unknown;
  try {
    data = await res.json();
  } catch {
    if (signal.aborted) throw offline();
    data = NO_BODY;
  }
  if (!res.ok) {
    const err = typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
    const code: ErrorCode = isErrorCode(err.error) ? err.error : 'internal';
    const message = typeof err.message === 'string' && err.message !== '' ? err.message : ERROR_TH[code];
    if (res.status === 401 && id && getIdentity()?.token === id.token) unauthorized?.();
    throw new ApiFail(res.status, code, message);
  }
  if (data === NO_BODY) throw new ApiFail(res.status, 'internal', ERROR_TH.internal);
  return data as T;
}

export const api: {
  createPlayer(req: NewPlayerReq): Promise<NewPlayerRes>;
  me(): Promise<ProfileRes>;
  updateMe(req: UpdateMeReq): Promise<ProfileRes>;
  submitRun(req: RunReq): Promise<RunRes>;
  buy(itemId: ItemId): Promise<ProfileRes>;
  equip(itemId: ItemId, equipped: boolean): Promise<ProfileRes>;
  leaderboard(): Promise<LeaderboardRes>;
} = {
  createPlayer: (req) => call('POST', '/api/players', req),
  me: () => call('GET', '/api/me'),
  updateMe: (req) => call('PATCH', '/api/me', req),
  submitRun: (req) => call('POST', '/api/runs', req),
  buy: (itemId) => call('POST', '/api/shop/buy', { itemId } satisfies BuyReq),
  equip: (itemId, equipped) => call('POST', '/api/shop/equip', { itemId, equipped } satisfies EquipReq),
  leaderboard: () => call('GET', '/api/leaderboard'),
};
