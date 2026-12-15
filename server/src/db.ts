import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import Database from 'better-sqlite3';
import {
  ALL_ITEM_IDS, MAX_LEVEL, SHOP_ITEMS, STARTER_ITEMS, checkPurchase, levelById, maxPlausibleCoins, starsFor, unlockedLevel,
  type DecorId, type ErrorCode, type ItemId, type LeaderRow, type Profile, type RunReq, type RunRes, type SkinId,
} from '@pun-puan/shared';

export interface DbOpts { now?: () => string }
type Stars = 0 | 1 | 2 | 3;

export interface Db {
  raw: Database.Database;
  createPlayer(name: string, flag: string): { id: string; token: string };
  playerIdByToken(token: string): string | null;
  profile(id: string): Profile | null;
  update(id: string, patch: { name?: string; flag?: string }): void;
  recordRun(id: string, req: RunReq): RunRes | { error: 'level_locked' };
  buy(id: string, itemId: string): { ok: true } | { ok: false; error: ErrorCode };
  equip(id: string, itemId: string, equipped: boolean): { ok: true } | { ok: false; error: ErrorCode };
  leaderboard(viewerId: string | null): { rows: LeaderRow[]; me: LeaderRow | null };
  close(): void;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY, name TEXT NOT NULL, flag TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
  coins INTEGER NOT NULL DEFAULT 0 CHECK (coins >= 0), shop_points INTEGER NOT NULL DEFAULT 0,
  highest_cleared INTEGER NOT NULL DEFAULT 0, equipped_skin TEXT NOT NULL DEFAULT 'cafe',
  created_at TEXT NOT NULL, points_at TEXT);
CREATE TABLE IF NOT EXISTS level_progress(player_id TEXT NOT NULL REFERENCES players(id), level_id INTEGER NOT NULL,
  best_stars INTEGER NOT NULL, best_coins INTEGER NOT NULL, plays INTEGER NOT NULL, PRIMARY KEY (player_id, level_id));
CREATE TABLE IF NOT EXISTS owned_items(player_id TEXT NOT NULL REFERENCES players(id), item_id TEXT NOT NULL,
  equipped INTEGER NOT NULL DEFAULT 0, acquired_at TEXT NOT NULL, PRIMARY KEY (player_id, item_id));
CREATE TABLE IF NOT EXISTS purchases(id INTEGER PRIMARY KEY AUTOINCREMENT, player_id TEXT NOT NULL REFERENCES players(id),
  item_id TEXT NOT NULL, price INTEGER NOT NULL, points INTEGER NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY AUTOINCREMENT, player_id TEXT NOT NULL REFERENCES players(id),
  level_id INTEGER NOT NULL, coins_claimed INTEGER NOT NULL, coins_accepted INTEGER NOT NULL, stars INTEGER NOT NULL,
  served INTEGER NOT NULL, wrong INTEGER NOT NULL, timed_out INTEGER NOT NULL, created_at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS players_points ON players(shop_points DESC, points_at, created_at);
`;

const sha256 = (s: string): string => createHash('sha256').update(s).digest('hex');
const DECOR_IDS = SHOP_ITEMS.filter((i) => i.kind === 'decor').map((i) => i.id);

export function openDb(file: string, opts: DbOpts = {}): Db {
  const now = opts.now ?? (() => new Date().toISOString());
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true });
  const raw = new Database(file);
  if (file !== ':memory:') raw.pragma('journal_mode = WAL');
  raw.pragma('foreign_keys = ON');
  raw.exec(SCHEMA);

  const q = {
    insPlayer: raw.prepare('INSERT INTO players(id,name,flag,token_hash,created_at) VALUES (?,?,?,?,?)'),
    insOwned: raw.prepare('INSERT INTO owned_items(player_id,item_id,equipped,acquired_at) VALUES (?,?,?,?)'),
    byHash: raw.prepare('SELECT id FROM players WHERE token_hash = ?'),
    player: raw.prepare('SELECT * FROM players WHERE id = ?'),
    owned: raw.prepare('SELECT item_id, equipped FROM owned_items WHERE player_id = ?'),
    progress: raw.prepare('SELECT level_id, best_stars FROM level_progress WHERE player_id = ?'),
  };

  function profile(id: string): Profile | null {
    const p = q.player.get(id) as
      | { id: string; name: string; flag: string; coins: number; shop_points: number; highest_cleared: number; equipped_skin: string }
      | undefined;
    if (!p) return null;
    const owned = q.owned.all(id) as { item_id: string; equipped: number }[];
    const ownedSet = new Set(owned.map((o) => o.item_id));
    const decorOn = new Set(owned.filter((o) => o.equipped === 1).map((o) => o.item_id));
    const stars: number[] = Array(MAX_LEVEL).fill(0);
    for (const r of q.progress.all(id) as { level_id: number; best_stars: number }[]) {
      if (r.level_id >= 1 && r.level_id <= MAX_LEVEL) stars[r.level_id - 1] = r.best_stars;
    }
    return {
      playerId: p.id, name: p.name, flag: p.flag, coins: p.coins, shopPoints: p.shop_points, highestCleared: p.highest_cleared, stars,
      owned: ALL_ITEM_IDS.filter((i) => ownedSet.has(i)),
      equippedSkin: p.equipped_skin as SkinId,
      equippedDecor: DECOR_IDS.filter((i) => decorOn.has(i)).map((i) => i.slice('decor:'.length) as DecorId),
    };
  }

  const createTx = raw.transaction((name: string, flag: string) => {
    const id = randomUUID();
    const token = randomBytes(32).toString('hex');
    const t = now();
    q.insPlayer.run(id, name, flag, sha256(token), t);
    for (const item of STARTER_ITEMS) q.insOwned.run(id, item, item === 'skin:cafe' ? 1 : 0, t);
    return { id, token };
  });

  const runTx = raw.transaction((id: string, req: RunReq): RunRes | { error: 'level_locked' } => {
    const prof = profile(id)!;
    const level = levelById(req.levelId);
    if (!level || req.levelId > unlockedLevel(prof.highestCleared)) return { error: 'level_locked' };
    const cap = maxPlausibleCoins(level, prof.owned);
    const accepted = Math.min(req.coins, cap);
    const stars = starsFor(level, accepted);
    const passed = stars >= 1;
    const newHighest = passed && req.levelId > prof.highestCleared ? req.levelId : prof.highestCleared;
    const newlyUnlocked = passed && req.levelId === prof.highestCleared + 1 && req.levelId < MAX_LEVEL ? req.levelId + 1 : null;
    raw.prepare('UPDATE players SET coins = coins + ?, highest_cleared = ? WHERE id = ?').run(accepted, newHighest, id);
    raw.prepare(
      `INSERT INTO level_progress(player_id,level_id,best_stars,best_coins,plays) VALUES (?,?,?,?,1)
       ON CONFLICT(player_id,level_id) DO UPDATE SET best_stars = MAX(best_stars, excluded.best_stars),
         best_coins = MAX(best_coins, excluded.best_coins), plays = plays + 1`,
    ).run(id, req.levelId, stars, accepted);
    raw.prepare(
      'INSERT INTO runs(player_id,level_id,coins_claimed,coins_accepted,stars,served,wrong,timed_out,created_at) VALUES (?,?,?,?,?,?,?,?,?)',
    ).run(id, req.levelId, req.coins, accepted, stars, req.served, req.wrong, req.timedOut, now());
    const after = profile(id)!;
    return {
      acceptedCoins: accepted, capped: req.coins > accepted, stars, passed,
      bestStars: after.stars[req.levelId - 1] as Stars, newlyUnlocked, profile: after,
    };
  });

  const buyTx = raw.transaction((id: string, itemId: string): { ok: true } | { ok: false; error: ErrorCode } => {
    const prof = profile(id)!;
    const chk = checkPurchase(prof, itemId);
    if (!chk.ok) return chk;
    const { item } = chk;
    const t = now();
    const upd = raw.prepare('UPDATE players SET coins = coins - ?, shop_points = shop_points + ?, points_at = ? WHERE id = ? AND coins >= ?')
      .run(item.price, item.points, t, id, item.price);
    if (upd.changes !== 1) return { ok: false, error: 'not_enough_coins' };
    q.insOwned.run(id, item.id, item.kind === 'decor' ? 1 : 0, t);
    raw.prepare('INSERT INTO purchases(player_id,item_id,price,points,created_at) VALUES (?,?,?,?,?)').run(id, item.id, item.price, item.points, t);
    if (item.kind === 'skin') raw.prepare('UPDATE players SET equipped_skin = ? WHERE id = ?').run(item.id.slice('skin:'.length), id);
    return { ok: true };
  });

  const toRow = (r: { rank: number; name: string; flag: string; shop_points: number; id: string }, viewer: string | null): LeaderRow =>
    ({ rank: r.rank, name: r.name, flag: r.flag, shopPoints: r.shop_points, you: viewer !== null && r.id === viewer });
  const RANKED = `SELECT id, name, flag, shop_points, ROW_NUMBER() OVER (ORDER BY shop_points DESC, points_at ASC, created_at ASC, id ASC) AS rank
                  FROM players WHERE shop_points > 0`;

  return {
    raw,
    createPlayer: (name, flag) => createTx(name, flag),
    playerIdByToken(token) {
      const r = q.byHash.get(sha256(token)) as { id: string } | undefined;
      return r?.id ?? null;
    },
    profile,
    update(id, patch) {
      if (patch.name !== undefined) raw.prepare('UPDATE players SET name = ? WHERE id = ?').run(patch.name, id);
      if (patch.flag !== undefined) raw.prepare('UPDATE players SET flag = ? WHERE id = ?').run(patch.flag, id);
    },
    recordRun: (id, req) => runTx(id, req),
    buy: (id, itemId) => buyTx(id, itemId),
    equip: (id, itemId, equipped) =>
      raw.transaction((): { ok: true } | { ok: false; error: ErrorCode } => {
        if (!(ALL_ITEM_IDS as readonly string[]).includes(itemId)) return { ok: false, error: 'unknown_item' };
        if (!itemId.startsWith('skin:') && !itemId.startsWith('decor:')) return { ok: false, error: 'not_equippable' };
        const has = q.owned.all(id).some((o) => (o as { item_id: string }).item_id === itemId);
        if (!has) return { ok: false, error: 'not_owned' };
        if (itemId.startsWith('skin:')) {
          if (!equipped) return { ok: false, error: 'not_equippable' };
          raw.prepare('UPDATE players SET equipped_skin = ? WHERE id = ?').run(itemId.slice('skin:'.length), id);
        } else {
          raw.prepare('UPDATE owned_items SET equipped = ? WHERE player_id = ? AND item_id = ?').run(equipped ? 1 : 0, id, itemId);
        }
        return { ok: true };
      })(),
    leaderboard(viewerId) {
      const rows = (raw.prepare(`${RANKED} ORDER BY rank LIMIT 50`).all() as Parameters<typeof toRow>[0][]).map((r) => toRow(r, viewerId));
      let me: LeaderRow | null = null;
      if (viewerId) {
        const r = raw.prepare(`SELECT * FROM (${RANKED}) WHERE id = ?`).get(viewerId) as Parameters<typeof toRow>[0] | undefined;
        if (r) me = toRow(r, viewerId);
      }
      return { rows, me };
    },
    close: () => raw.close(),
  };
}

export function seedForTest(db: Db, playerId: string, v: { coins?: number; highestCleared?: number }): void {
  if (v.coins !== undefined) db.raw.prepare('UPDATE players SET coins = ? WHERE id = ?').run(v.coins, playerId);
  if (v.highestCleared !== undefined) db.raw.prepare('UPDATE players SET highest_cleared = ? WHERE id = ?').run(v.highestCleared, playerId);
}

export type { ItemId };
