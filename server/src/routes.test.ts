import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { ERROR_TH, LEVELS, STARTER_ITEMS, starsFor, type ErrorCode, type NewPlayerRes } from '@pun-puan/shared';
import { buildApp } from './app';
import { openDb, seedForTest, type Db } from './db';

let db: Db;
let app: ReturnType<typeof buildApp>;
beforeEach(() => {
  let t = 0;
  const now = () => new Date(Date.UTC(2026, 0, 1, 0, 0, t++)).toISOString();
  db = openDb(':memory:', { now });
  app = buildApp({ db, now });
});

const J = { 'content-type': 'application/json' };
const post = (path: string, body: unknown, token?: string, method = 'POST') =>
  app.request(path, { method, headers: { ...J, ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const get = (path: string, token?: string) => app.request(path, { headers: token ? { authorization: `Bearer ${token}` } : {} });
async function mk(name = 'ผู้เล่น', flag = 'TH'): Promise<NewPlayerRes> {
  const r = await post('/api/players', { name, flag });
  expect(r.status).toBe(201);
  return (await r.json()) as NewPlayerRes;
}
async function expectErr(res: Response, status: number, code: ErrorCode) {
  expect(res.status).toBe(status);
  expect(await res.json()).toEqual({ error: code, message: ERROR_TH[code] });
}
const checkInvariants = (id: string) => {
  const sum = db.raw.prepare('SELECT COALESCE(SUM(points),0) s FROM purchases WHERE player_id=?').get(id) as { s: number };
  const p = db.raw.prepare('SELECT coins, shop_points FROM players WHERE id=?').get(id) as { coins: number; shop_points: number };
  expect(p.shop_points).toBe(sum.s);
  expect(p.coins).toBeGreaterThanOrEqual(0);
};

describe('create player', () => {
  it('201 and profile', async () => {
    const r = await post('/api/players', { name: '  มะม่วง ', flag: 'TH' });
    expect(r.status).toBe(201);
    const b = (await r.json()) as NewPlayerRes;
    expect(b.token).toMatch(/^[0-9a-f]{64}$/);
    expect(b.profile).toEqual({
      playerId: b.playerId, name: 'มะม่วง', flag: 'TH', coins: 0, shopPoints: 0, highestCleared: 0,
      stars: Array(15).fill(0), owned: [...STARTER_ITEMS], equippedSkin: 'cafe', equippedDecor: [],
    });
    const row = db.raw.prepare('SELECT * FROM players WHERE id=?').get(b.playerId) as Record<string, unknown>;
    expect(row.token_hash).toBe(createHash('sha256').update(b.token).digest('hex'));
    expect(Object.values(row).some((v) => v === b.token)).toBe(false);
  });
  it('bad input', async () => {
    for (const name of ['', 'x'.repeat(17), 123, '​']) await expectErr(await post('/api/players', { name, flag: 'TH' }), 400, 'bad_name');
    for (const name of ['\u202Eabc 123', 'ab\u2066c\u2069', 'ก\u200Fข']) await expectErr(await post('/api/players', { name, flag: 'IL' }), 400, 'bad_name');
    for (const flag of ['XX', 'th']) await expectErr(await post('/api/players', { name: 'a', flag }), 400, 'bad_flag');
    await expectErr(await post('/api/players', { name: 'a' }), 400, 'bad_flag');
    await expectErr(await post('/api/players', '{'), 400, 'bad_request');
    await expectErr(await post('/api/players', '[1]'), 400, 'bad_request');
    await expectErr(await post('/api/players', { name: 'a', flag: 'TH', x: 1 }), 400, 'bad_request');
    await expectErr(await app.request('/api/players', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{"name":"a","flag":"TH"}' }), 400, 'bad_request');
    await expectErr(await post('/api/players', { name: 'a'.repeat(10000), flag: 'TH' }), 413, 'too_large');
    expect((await get('/api/health')).status).toBe(200);
  });
});

describe('auth', () => {
  it('401', async () => {
    await expectErr(await get('/api/me'), 401, 'unauthorized');
    await expectErr(await get('/api/me', 'abc'), 401, 'unauthorized');
    await expectErr(await get('/api/me', 'f'.repeat(64)), 401, 'unauthorized');
    const { token } = await mk();
    expect((await get('/api/me', token)).status).toBe(200);
  });
});

describe('PATCH /api/me', () => {
  it('rules', async () => {
    const { token } = await mk();
    const r = await post('/api/me', { flag: 'JP' }, token, 'PATCH');
    expect(r.status).toBe(200);
    expect(((await r.json()) as { profile: { flag: string } }).profile.flag).toBe('JP');
    await expectErr(await post('/api/me', {}, token, 'PATCH'), 400, 'bad_request');
    await expectErr(await post('/api/me', { flag: 'JP', coins: 5 }, token, 'PATCH'), 400, 'bad_request');
    await expectErr(await post('/api/me', { name: 'x'.repeat(17) }, token, 'PATCH'), 400, 'bad_name');
    await expectErr(await post('/api/me', { name: '\u202Eabc 123' }, token, 'PATCH'), 400, 'bad_name');
    await expectErr(await post('/api/me', { flag: 'xx' }, token, 'PATCH'), 400, 'bad_flag');
    await expectErr(await post('/api/me', { name: 'b' }, undefined, 'PATCH'), 401, 'unauthorized');
  });
});

describe('runs', () => {
  it('flow', async () => {
    const { token } = await mk();
    const run = (b: object) => post('/api/runs', { served: 8, wrong: 1, timedOut: 1, ...b }, token);
    let r = await run({ levelId: 1, coins: 70 });
    expect(r.status).toBe(200);
    let b = (await r.json()) as any;
    expect(b).toMatchObject({ acceptedCoins: 70, capped: false, stars: starsFor(LEVELS[0]!, 70), passed: true, bestStars: 2, newlyUnlocked: 2 });
    expect(b.stars).toBe(2);
    expect(b.profile).toMatchObject({ coins: 70, highestCleared: 1 });
    expect(b.profile.stars[0]).toBe(2);
    r = await run({ levelId: 1, coins: 10 });
    b = await r.json();
    expect(b).toMatchObject({ stars: 0, bestStars: 2, newlyUnlocked: null, passed: false });
    expect(b.profile.coins).toBe(80);
    await expectErr(await run({ levelId: 3, coins: 10 }), 403, 'level_locked');
    b = await (await run({ levelId: 1, coins: 999999 })).json();
    expect(b).toMatchObject({ acceptedCoins: 231, capped: true });
  });
  it('bad bodies', async () => {
    const { token } = await mk();
    const ok = { levelId: 1, coins: 5, served: 1, wrong: 0, timedOut: 0 };
    for (const bad of [{ levelId: '1' }, { levelId: 0 }, { levelId: 16 }, { levelId: 1.5 }, { coins: -1 }, { coins: 1.5 }, { coins: 1_000_001 }, { served: 10_001 }, { wrong: '0' }, { extra: 1 }])
      await expectErr(await post('/api/runs', { ...ok, ...bad }, token), 400, 'bad_request');
    const { served: _s, ...missing } = ok;
    await expectErr(await post('/api/runs', missing, token), 400, 'bad_request');
    await expectErr(await post('/api/runs', ok), 401, 'unauthorized');
  });
});

describe('buy', () => {
  it('economy', async () => {
    const { token, playerId } = await mk();
    const buy = (itemId: unknown) => post('/api/shop/buy', { itemId }, token);
    seedForTest(db, playerId, { coins: 500 });
    const r = await buy('decor:plant');
    expect(r.status).toBe(200);
    const p = ((await r.json()) as any).profile;
    expect(p.coins).toBe(380);
    expect(p.shopPoints).toBe(180);
    expect(p.owned).toContain('decor:plant');
    expect(p.equippedDecor).toContain('plant');
    checkInvariants(playerId);
    await expectErr(await buy('decor:plant'), 409, 'already_owned');
    expect(db.profile(playerId)!.coins).toBe(380);
    await expectErr(await buy('ing:blueberry'), 403, 'requirement_missing');
    seedForTest(db, playerId, { highestCleared: 5 });
    await expectErr(await buy('equip:blender_speed_2'), 403, 'requirement_missing');
    seedForTest(db, playerId, { coins: 100 });
    await expectErr(await buy('decor:lamp'), 409, 'not_enough_coins');
    await expectErr(await buy('unknown'), 404, 'unknown_item');
    await expectErr(await buy(5), 400, 'bad_request');
    await expectErr(await buy('x'.repeat(65)), 400, 'bad_request');
    await expectErr(await post('/api/shop/buy', { itemId: 'decor:lamp', n: 1 }, token), 400, 'bad_request');
    expect(db.profile(playerId)!.coins).toBe(100);
    checkInvariants(playerId);
  });
  it('skin equips on purchase', async () => {
    const { token, playerId } = await mk();
    seedForTest(db, playerId, { coins: 1500, highestCleared: 4 });
    const p = ((await (await post('/api/shop/buy', { itemId: 'skin:beach' }, token)).json()) as any).profile;
    expect(p.equippedSkin).toBe('beach');
    expect(p.shopPoints).toBe(1800);
    checkInvariants(playerId);
  });
});

describe('equip', () => {
  it('rules', async () => {
    const { token, playerId } = await mk();
    seedForTest(db, playerId, { coins: 1500, highestCleared: 4 });
    await post('/api/shop/buy', { itemId: 'decor:plant' }, token);
    await post('/api/shop/buy', { itemId: 'skin:beach' }, token);
    const eq = (itemId: unknown, equipped: unknown) => post('/api/shop/equip', { itemId, equipped }, token);
    let p = ((await (await eq('skin:cafe', true)).json()) as any).profile;
    expect(p.equippedSkin).toBe('cafe');
    await expectErr(await eq('skin:beach', false), 409, 'not_equippable');
    p = ((await (await eq('decor:plant', false)).json()) as any).profile;
    expect(p.equippedDecor).toEqual([]);
    p = ((await (await eq('decor:plant', true)).json()) as any).profile;
    expect(p.equippedDecor).toEqual(['plant']);
    await expectErr(await eq('decor:lamp', true), 409, 'not_owned');
    await expectErr(await eq('skin:neon', true), 409, 'not_owned');
    await expectErr(await eq('ing:banana', true), 409, 'not_equippable');
    await expectErr(await eq('decor:sofa', true), 404, 'unknown_item');
    await expectErr(await eq('decor:plant', 'yes'), 400, 'bad_request');
    await expectErr(await eq(5, true), 400, 'bad_request');
  });
});

describe('leaderboard', () => {
  it('ordering and me', async () => {
    const mkBuyer = async (name: string, buys: string[]) => {
      const pl = await mk(name, 'JP');
      seedForTest(db, pl.playerId, { coins: 5000, highestCleared: 15 });
      for (const itemId of buys) await post('/api/shop/buy', { itemId }, pl.token);
      return pl;
    };
    const a = await mkBuyer('A', ['decor:plant', 'decor:balloons']);
    const b = await mkBuyer('B', ['decor:plant']);
    const c = await mkBuyer('C', ['decor:plant']);
    await mkBuyer('Z', []);
    const rows = ((await (await get('/api/leaderboard')).json()) as any);
    expect(rows.me).toBeNull();
    expect(rows.rows.map((r: any) => [r.rank, r.name, r.shopPoints, r.you])).toEqual([[1, 'A', 405, false], [2, 'B', 180, false], [3, 'C', 180, false]]);
    for (const r of rows.rows) expect(Object.keys(r)).toEqual(['rank', 'name', 'flag', 'shopPoints', 'you']);
    const mine = ((await (await get('/api/leaderboard', c.token)).json()) as any);
    expect(mine.me).toEqual({ rank: 3, name: 'C', flag: 'JP', shopPoints: 180, you: true });
    expect(mine.rows[2]).toEqual(mine.me);
    expect(((await (await get('/api/leaderboard', 'garbage')).json()) as any).me).toBeNull();
    void a; void b;
  });
});
