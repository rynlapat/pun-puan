import { bodyLimit } from 'hono/body-limit';
import type { Context, Hono } from 'hono';
import { ERROR_TH, MAX_LEVEL, isCountry, type ErrorCode, type RunReq } from '@pun-puan/shared';
import type { Db } from './db';
import { bearerToken, cleanName, intIn, isPlainObject, onlyKeys } from './validate';

const STATUS: Record<ErrorCode, 400 | 401 | 403 | 404 | 409 | 413 | 500> = {
  bad_request: 400, bad_name: 400, bad_flag: 400, unauthorized: 401, not_found: 404, level_locked: 403,
  unknown_item: 404, already_owned: 409, not_owned: 409, requirement_missing: 403, not_enough_coins: 409,
  not_equippable: 409, too_large: 413, internal: 500,
};
export const fail = (c: Context, code: ErrorCode) => c.json({ error: code, message: ERROR_TH[code] }, STATUS[code]);

async function readBody(c: Context): Promise<Record<string, unknown> | null> {
  if (!/^application\/json\s*(;|$)/i.test(c.req.header('content-type') ?? '')) return null;
  try {
    const v: unknown = JSON.parse(await c.req.text());
    return isPlainObject(v) ? v : null;
  } catch {
    return null;
  }
}

export function registerRoutes(app: Hono, db: Db): void {
  app.use('/api/*', bodyLimit({ maxSize: 2048, onError: (c) => fail(c, 'too_large') }));

  const authId = (c: Context): string | null => {
    const t = bearerToken(c.req.header('authorization'));
    return t ? db.playerIdByToken(t) : null;
  };

  app.post('/api/players', async (c) => {
    const b = await readBody(c);
    if (!b || !onlyKeys(b, ['name', 'flag'])) return fail(c, 'bad_request');
    const name = cleanName(b.name);
    if (name === null) return fail(c, 'bad_name');
    if (!isCountry(b.flag)) return fail(c, 'bad_flag');
    const { id, token } = db.createPlayer(name, b.flag);
    return c.json({ playerId: id, token, profile: db.profile(id)! }, 201);
  });

  app.get('/api/me', (c) => {
    const id = authId(c);
    return id ? c.json({ profile: db.profile(id)! }) : fail(c, 'unauthorized');
  });

  app.patch('/api/me', async (c) => {
    const id = authId(c);
    if (!id) return fail(c, 'unauthorized');
    const b = await readBody(c);
    if (!b || !onlyKeys(b, ['name', 'flag']) || (b.name === undefined && b.flag === undefined)) return fail(c, 'bad_request');
    const patch: { name?: string; flag?: string } = {};
    if (b.name !== undefined) {
      const n = cleanName(b.name);
      if (n === null) return fail(c, 'bad_name');
      patch.name = n;
    }
    if (b.flag !== undefined) {
      if (!isCountry(b.flag)) return fail(c, 'bad_flag');
      patch.flag = b.flag;
    }
    db.update(id, patch);
    return c.json({ profile: db.profile(id)! });
  });

  app.post('/api/runs', async (c) => {
    const id = authId(c);
    if (!id) return fail(c, 'unauthorized');
    const b = await readBody(c);
    if (!b || !onlyKeys(b, ['levelId', 'coins', 'served', 'wrong', 'timedOut'])) return fail(c, 'bad_request');
    if (!intIn(b.levelId, 1, MAX_LEVEL) || !intIn(b.coins, 0, 1_000_000) || !intIn(b.served, 0, 10_000) || !intIn(b.wrong, 0, 10_000) || !intIn(b.timedOut, 0, 10_000))
      return fail(c, 'bad_request');
    const res = db.recordRun(id, b as unknown as RunReq);
    return 'error' in res ? fail(c, res.error) : c.json(res);
  });

  app.post('/api/shop/buy', async (c) => {
    const id = authId(c);
    if (!id) return fail(c, 'unauthorized');
    const b = await readBody(c);
    if (!b || !onlyKeys(b, ['itemId']) || typeof b.itemId !== 'string' || b.itemId.length > 64) return fail(c, 'bad_request');
    const r = db.buy(id, b.itemId);
    return r.ok ? c.json({ profile: db.profile(id)! }) : fail(c, r.error);
  });

  app.post('/api/shop/equip', async (c) => {
    const id = authId(c);
    if (!id) return fail(c, 'unauthorized');
    const b = await readBody(c);
    if (!b || !onlyKeys(b, ['itemId', 'equipped']) || typeof b.itemId !== 'string' || b.itemId.length > 64 || typeof b.equipped !== 'boolean')
      return fail(c, 'bad_request');
    const r = db.equip(id, b.itemId, b.equipped);
    return r.ok ? c.json({ profile: db.profile(id)! }) : fail(c, r.error);
  });

  app.get('/api/leaderboard', (c) => c.json(db.leaderboard(authId(c))));
}
