import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import { ERROR_TH } from '@pun-puan/shared';
import { ApiFail, TIMEOUT_MS, api, onUnauthorized } from './api';
import { clearIdentity, setIdentity } from './identity';

const token = '0123456789abcdef'.repeat(4);
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

let fetchMock: Mock<typeof fetch>;
const lastCall = () => {
  const [url, init] = fetchMock.mock.calls.at(-1)!;
  return { url, method: init?.method, headers: new Headers(init?.headers), body: init?.body };
};
const failure = (p: Promise<unknown>) => p.then(() => { throw new Error('expected a rejection'); }, (e: unknown) => e);

beforeEach(() => {
  localStorage.clear();
  fetchMock = vi.fn<typeof fetch>(async () => json(200, {}));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  onUnauthorized(null);
});

describe('api requests', () => {
  it('sends authorization: Bearer <token> when an identity exists', async () => {
    setIdentity({ playerId: 'p-1', token });
    await api.me();
    expect(lastCall().headers.get('authorization')).toBe(`Bearer ${token}`);
  });

  it('sends no authorization header without an identity', async () => {
    await api.leaderboard();
    expect(lastCall().headers.has('authorization')).toBe(false);
  });

  it.each([
    ['createPlayer', () => api.createPlayer({ name: 'มะม่วง', flag: 'TH' }), 'POST', '/api/players', { name: 'มะม่วง', flag: 'TH' }],
    ['me', () => api.me(), 'GET', '/api/me', undefined],
    ['updateMe', () => api.updateMe({ flag: 'JP' }), 'PATCH', '/api/me', { flag: 'JP' }],
    ['submitRun', () => api.submitRun({ levelId: 1, coins: 70, served: 8, wrong: 1, timedOut: 1 }), 'POST', '/api/runs',
      { levelId: 1, coins: 70, served: 8, wrong: 1, timedOut: 1 }],
    ['buy', () => api.buy('decor:plant'), 'POST', '/api/shop/buy', { itemId: 'decor:plant' }],
    ['equip', () => api.equip('decor:plant', false), 'POST', '/api/shop/equip', { itemId: 'decor:plant', equipped: false }],
    ['leaderboard', () => api.leaderboard(), 'GET', '/api/leaderboard', undefined],
  ] as const)('%s → %s %s', async (_name, run, method, url, body) => {
    await run();
    const call = lastCall();
    expect(call.method).toBe(method);
    expect(call.url).toBe(url);
    if (body === undefined) {
      expect(call.body).toBeUndefined();
      expect(call.headers.has('content-type')).toBe(false);
    } else {
      expect(JSON.parse(String(call.body))).toEqual(body);
      expect(call.headers.get('content-type')).toBe('application/json');
    }
  });

  it('resolves with the parsed body', async () => {
    fetchMock.mockResolvedValueOnce(json(200, { ok: 'yes' }));
    await expect(api.leaderboard()).resolves.toEqual({ ok: 'yes' });
  });
});

describe('api failures', () => {
  it('turns an error body into ApiFail with its code and message', async () => {
    fetchMock.mockResolvedValueOnce(json(409, { error: 'not_enough_coins', message: 'เหรียญไม่พอ' }));
    const e = await failure(api.buy('decor:lamp'));
    expect(e).toBeInstanceOf(ApiFail);
    expect(e).toBeInstanceOf(Error);
    expect(e).toMatchObject({ status: 409, code: 'not_enough_coins', message: 'เหรียญไม่พอ' });
  });

  it('turns a rejected fetch into a network failure', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const e = await failure(api.me());
    expect(e).toBeInstanceOf(ApiFail);
    expect(e).toMatchObject({ status: 0, code: 'network', message: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' });
  });

  it('treats a non-JSON error body as internal', async () => {
    fetchMock.mockResolvedValueOnce(new Response('<h1>Bad Gateway</h1>', { status: 500 }));
    const e = await failure(api.me());
    expect(e).toMatchObject({ status: 500, code: 'internal', message: ERROR_TH.internal });
  });

  it('treats an unknown error code as internal and falls back to the Thai message', async () => {
    fetchMock.mockResolvedValueOnce(json(400, { error: 'weird' }));
    expect(await failure(api.me())).toMatchObject({ status: 400, code: 'internal', message: ERROR_TH.internal });
    fetchMock.mockResolvedValueOnce(json(401, { error: 'unauthorized' }));
    expect(await failure(api.me())).toMatchObject({ status: 401, code: 'unauthorized', message: ERROR_TH.unauthorized });
  });

  it('rejects a 2xx answer that is not JSON', async () => {
    fetchMock.mockResolvedValueOnce(new Response('hello', { status: 200 }));
    expect(await failure(api.me())).toMatchObject({ status: 200, code: 'internal' });
  });
});

describe('api — 401 after boot', () => {
  it('calls the unauthorized hook before rejecting, when the request carried the stored token', async () => {
    setIdentity({ playerId: 'p-1', token });
    const order: string[] = [];
    onUnauthorized(() => order.push('hook'));
    fetchMock.mockResolvedValueOnce(json(401, { error: 'unauthorized', message: ERROR_TH.unauthorized }));
    const e = await failure(api.buy('decor:plant').catch((err: unknown) => {
      order.push('rejected');
      throw err;
    }));
    expect(e).toMatchObject({ status: 401, code: 'unauthorized', message: ERROR_TH.unauthorized });
    expect(order).toEqual(['hook', 'rejected']);
  });

  it('does not call it without a token, for other refusals, or once the hook is removed', async () => {
    const hook = vi.fn();
    onUnauthorized(hook);
    fetchMock.mockResolvedValueOnce(json(401, { error: 'unauthorized' }));
    await failure(api.me());
    setIdentity({ playerId: 'p-1', token });
    for (const [status, error] of [[403, 'requirement_missing'], [409, 'not_enough_coins'], [500, 'internal']] as const) {
      fetchMock.mockResolvedValueOnce(json(status, { error }));
      await failure(api.buy('decor:plant'));
    }
    onUnauthorized(null);
    fetchMock.mockResolvedValueOnce(json(401, { error: 'unauthorized' }));
    await failure(api.me());
    expect(hook).not.toHaveBeenCalled();
  });

  it('ignores a late 401 for a token that is no longer the stored one', async () => {
    setIdentity({ playerId: 'p-1', token });
    const hook = vi.fn();
    onUnauthorized(hook);
    fetchMock.mockImplementationOnce(async () => {
      clearIdentity();
      setIdentity({ playerId: 'p-2', token: 'f'.repeat(64) });
      return json(401, { error: 'unauthorized' });
    });
    expect(await failure(api.me())).toMatchObject({ status: 401 });
    expect(hook).not.toHaveBeenCalled();
  });
});

describe('api — timeout', () => {
  it('gives every request a 10 s timeout signal', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout');
    await api.leaderboard();
    expect(TIMEOUT_MS).toBe(10_000);
    expect(timeout).toHaveBeenCalledWith(10_000);
    expect(fetchMock.mock.calls.at(-1)![1]?.signal).toBe(timeout.mock.results.at(-1)!.value);
  });

  it('a request that times out is a network failure, like a refused connection', async () => {
    const clock = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal);
    fetchMock.mockImplementationOnce((_url, init) => new Promise<Response>((_resolve, reject) => {
      init!.signal!.addEventListener('abort', () => reject(init!.signal!.reason));
    }));
    const pending = failure(api.submitRun({ levelId: 1, coins: 70, served: 8, wrong: 1, timedOut: 1 }));
    clock.abort(new DOMException('The operation timed out.', 'TimeoutError'));
    const e = await pending;
    expect(e).toBeInstanceOf(ApiFail);
    expect(e).toMatchObject({ status: 0, code: 'network', message: 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้' });
  });

  it('an answer that stalls mid-body until the timeout is a network failure too', async () => {
    const clock = new AbortController();
    vi.spyOn(AbortSignal, 'timeout').mockReturnValue(clock.signal);
    const res = json(200, {});
    vi.spyOn(res, 'json').mockImplementation(() => new Promise((_resolve, reject) => {
      clock.signal.addEventListener('abort', () => reject(clock.signal.reason));
    }));
    fetchMock.mockResolvedValueOnce(res);
    const pending = failure(api.me());
    await Promise.resolve();
    clock.abort(new DOMException('The operation timed out.', 'TimeoutError'));
    expect(await pending).toMatchObject({ status: 0, code: 'network' });
  });
});
