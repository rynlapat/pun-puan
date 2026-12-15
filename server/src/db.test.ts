import { describe, expect, it } from 'vitest';
import { STARTER_ITEMS } from '@pun-puan/shared';
import { openDb, seedForTest } from './db';

describe('db', () => {
  it('creates a player with starter items and stores only the token hash', () => {
    const db = openDb(':memory:');
    const { id, token } = db.createPlayer('ก', 'TH');
    expect(db.playerIdByToken(token)).toBe(id);
    expect(db.playerIdByToken('0'.repeat(64))).toBeNull();
    const p = db.profile(id)!;
    expect(p.owned).toEqual([...STARTER_ITEMS]);
    expect(p.equippedSkin).toBe('cafe');
    seedForTest(db, id, { coins: 5, highestCleared: 2 });
    expect(db.profile(id)).toMatchObject({ coins: 5, highestCleared: 2 });
    db.close();
  });

  it('breaks an exact leaderboard tie by id, the same way in the top 50 and in the own row', () => {
    const db = openDb(':memory:', { now: () => '2026-01-01T00:00:00.000Z' });
    const ids = Array.from({ length: 53 }, (_, i) => db.createPlayer(`p${i}`, 'TH').id);
    for (const id of ids) {
      seedForTest(db, id, { coins: 500 });
      expect(db.buy(id, 'decor:plant')).toEqual({ ok: true });
    }
    const byId = [...ids].sort();
    const name = (id: string) => db.profile(id)!.name;
    const top = db.leaderboard(null).rows;
    expect(top.map((r) => r.rank)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
    expect(top.map((r) => r.name)).toEqual(byId.slice(0, 50).map(name));
    for (const [i, id] of byId.entries()) {
      const { rows, me } = db.leaderboard(id);
      expect(me).toMatchObject({ rank: i + 1, name: name(id), you: true });
      if (i < 50) expect(rows[i]).toEqual(me);
      else expect(rows.some((r) => r.you)).toBe(false);
    }
    db.close();
  });
});
