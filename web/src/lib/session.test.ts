import { LEVELS, STARTER_ITEMS, type ItemId, type Profile, type RunReq, type RunRes } from '@pun-puan/shared';
import { describe, expect, it, vi } from 'vitest';
import { ApiFail } from './api';
import { createSession, type SessionDeps } from './session.svelte';
import { eventToast } from './toasts';

const LEVEL_1 = LEVELS[0]!;

const makeProfile = (owned: readonly ItemId[] = STARTER_ITEMS): Profile => ({
  playerId: 'p-1', name: 'ทดสอบ', flag: 'TH', coins: 0, shopPoints: 0, highestCleared: 0,
  stars: Array.from({ length: 15 }, () => 0), owned: [...owned], equippedSkin: 'cafe', equippedDecor: [],
});

const answer = (req: RunReq): RunRes => ({
  acceptedCoins: req.coins, capped: false, stars: 1, passed: true, bestStars: 1, newlyUnlocked: 2,
  profile: { ...makeProfile(), coins: req.coins, highestCleared: 1 },
});

function fakeDoc() {
  const listeners = new Set<() => void>();
  return {
    hidden: false,
    listeners,
    addEventListener(_type: 'visibilitychange', f: () => void) { listeners.add(f); },
    removeEventListener(_type: 'visibilitychange', f: () => void) { listeners.delete(f); },
    fire() { for (const f of [...listeners]) f(); },
  };
}

interface Setup { owned?: readonly ItemId[]; submit?: SessionDeps['submit']; doc?: ReturnType<typeof fakeDoc> }

function setup(opts: Setup = {}) {
  let now = 5000;
  let ids = 0;
  const pending = new Map<number, (t: number) => void>();
  const submit = vi.fn(opts.submit ?? (async (req: RunReq) => answer(req)));
  const deps: SessionDeps = {
    now: () => now,
    raf: (cb) => {
      ids += 1;
      pending.set(ids, cb);
      return ids;
    },
    cancelRaf: (id) => {
      pending.delete(id);
    },
    submit,
    seed: 1,
    doc: opts.doc,
  };
  const session = createSession(LEVEL_1, makeProfile(opts.owned), deps);
  const t = {
    session,
    submit,
    wait(ms: number) {
      now += ms;
    },
    frame(ms = 16) {
      now += ms;
      const due = [...pending.values()];
      pending.clear();
      for (const cb of due) cb(now);
    },
    frames(n: number, ms = 16) {
      for (let i = 0; i < n; i++) t.frame(ms);
    },
    pendingFrames: () => pending.size,
    peekFrame: () => [...pending.values()][0],
    untilCustomer() {
      for (let i = 0; i < 500 && session.sim.customers.length === 0; i++) t.frame();
      return session.sim.customers[0]!;
    },
    toTheEnd() {
      session.setTimeScale(20);
      for (let i = 0; i < 2000 && session.phase === 'playing'; i++) t.frame();
    },
  };
  return t;
}

describe('session — clock', () => {
  it('builds the sim from the profile: owned ingredients and equipment', () => {
    const starter = setup().session.sim.config;
    expect(starter).toMatchObject({ level: LEVEL_1, ingredients: ['banana', 'strawberry', 'mango', 'milk', 'ice'], blendMs: 1500, blenders: 1, patienceBonus: 0 });
    const kitted = setup({ owned: [...STARTER_ITEMS, 'ing:kiwi', 'equip:blender_speed_1', 'equip:second_blender', 'equip:bell_1'] }).session.sim;
    expect(kitted.config).toMatchObject({ blendMs: 1100, blenders: 2, patienceBonus: 0.15 });
    expect(kitted.config.ingredients).toContain('kiwi');
    expect(kitted.blenders).toHaveLength(2);
  });

  it('advances the sim by the real frame time: 10 frames of 16 ms → 160 ms', () => {
    const t = setup();
    t.session.start();
    t.frames(10);
    expect(t.session.sim.timeMs).toBe(160);
    expect(t.session.phase).toBe('playing');
  });

  it('a long gap between two frames costs at most 100 ms', () => {
    const t = setup();
    t.session.start();
    t.frame(5000);
    expect(t.session.sim.timeMs).toBe(100);
  });

  it('pause() freezes the sim; resume() after a 5 s gap does not jump', () => {
    const t = setup();
    t.session.start();
    t.frames(10);
    t.session.pause();
    expect(t.session.paused).toBe(true);
    t.frames(10);
    expect(t.session.sim.timeMs).toBe(160);
    t.wait(5000);
    t.session.resume();
    expect(t.session.paused).toBe(false);
    t.frame(16);
    expect(t.session.sim.timeMs).toBe(176);
  });

  it('togglePause() flips between paused and running', () => {
    const t = setup();
    t.session.start();
    t.session.togglePause();
    expect(t.session.paused).toBe(true);
    t.session.togglePause();
    expect(t.session.paused).toBe(false);
  });

  it('setTimeScale(10) makes a 16 ms frame worth 160 ms of game time', () => {
    const t = setup();
    t.session.start();
    t.session.setTimeScale(10);
    t.frame(16);
    expect(t.session.sim.timeMs).toBe(160);
  });

  it('setTimeScale clamps to a whole number from 1 to 20', () => {
    const t = setup();
    t.session.start();
    t.session.setTimeScale(99);
    t.frame(16);
    expect(t.session.sim.timeMs).toBe(320);
    t.session.setTimeScale(0);
    t.frame(16);
    expect(t.session.sim.timeMs).toBe(336);
    t.session.setTimeScale(Number.NaN);
    t.frame(16);
    expect(t.session.sim.timeMs).toBe(352);
    t.session.setTimeScale(2.4);
    t.frame(16);
    expect(t.session.sim.timeMs).toBe(384);
  });

  it('a sped-up long gap still costs at most 100 ms of real time', () => {
    const t = setup();
    t.session.start();
    t.session.setTimeScale(20);
    t.frame(5000);
    expect(t.session.sim.timeMs).toBe(2000);
  });

  it('pauses when the tab is hidden, and stays paused when it comes back', () => {
    const doc = fakeDoc();
    const t = setup({ doc });
    t.session.start();
    expect(doc.listeners.size).toBe(1);
    doc.hidden = true;
    doc.fire();
    expect(t.session.paused).toBe(true);
    doc.hidden = false;
    doc.fire();
    expect(t.session.paused).toBe(true);
  });

  it('stop() cancels the frame loop and removes the listener; nothing is submitted', () => {
    const doc = fakeDoc();
    const t = setup({ doc });
    t.session.start();
    t.frames(3);
    expect(t.pendingFrames()).toBe(1);
    t.session.stop();
    expect(t.pendingFrames()).toBe(0);
    expect(doc.listeners.size).toBe(0);
    t.frames(5);
    expect(t.session.sim.timeMs).toBe(48);
    expect(t.submit).not.toHaveBeenCalled();
  });

  it('start() twice still runs a single frame loop', () => {
    const t = setup();
    t.session.start();
    t.session.start();
    expect(t.pendingFrames()).toBe(1);
    t.frames(10);
    expect(t.session.sim.timeMs).toBe(160);
  });
});

describe('session — actions and toasts', () => {
  it('runs actions on the current state at once', () => {
    const t = setup();
    t.session.start();
    t.session.addIngredient('banana');
    t.session.addIngredient('milk');
    expect(t.session.sim.blenders[0]!.items).toEqual(['banana', 'milk']);
  });

  it('a rejected action shows its toast for 1800 ms', () => {
    const t = setup();
    t.session.start();
    t.session.addIngredient('kiwi');
    expect(t.session.toast).toBe('ยังไม่ได้ปลดล็อกวัตถุดิบนี้');
    t.frame(1799);
    expect(t.session.toast).toBe('ยังไม่ได้ปลดล็อกวัตถุดิบนี้');
    t.frame(1);
    expect(t.session.toast).toBeNull();
  });

  it('the newest toast replaces the older one and gets its own 1800 ms', () => {
    const t = setup();
    t.session.start();
    t.session.addIngredient('kiwi');
    t.frame(1000);
    t.session.blend();
    expect(t.session.toast).toBe('ยังไม่มีวัตถุดิบในโถ');
    t.frame(1000);
    expect(t.session.toast).toBe('ยังไม่มีวัตถุดิบในโถ');
    t.frame(800);
    expect(t.session.toast).toBeNull();
  });

  it('tapBlender on the active idle jar with items starts blending', () => {
    const t = setup();
    t.session.start();
    t.session.addIngredient('banana');
    t.session.tapBlender(0);
    expect(t.session.sim.blenders[0]!.status).toBe('blending');
  });

  it('tapBlender on an empty jar says why nothing happens', () => {
    const t = setup();
    t.session.start();
    t.session.tapBlender(0);
    expect(t.session.sim.blenders[0]!.status).toBe('idle');
    expect(t.session.toast).toBe('ยังไม่มีวัตถุดิบในโถ');
  });

  it('with two blenders, tapping the other one selects it; Tab-style switching flips between them', () => {
    const t = setup({ owned: [...STARTER_ITEMS, 'equip:second_blender'] });
    t.session.start();
    t.session.tapBlender(1);
    expect(t.session.sim.activeBlender).toBe(1);
    t.session.addIngredient('mango');
    expect(t.session.sim.blenders[1]!.items).toEqual(['mango']);
    t.session.tapBlender(1);
    expect(t.session.sim.blenders[1]!.status).toBe('blending');
    t.session.switchBlender();
    expect(t.session.sim.activeBlender).toBe(1);
    t.session.switchBlender();
    expect(t.session.sim.activeBlender).toBe(0);
    t.session.selectBlender(1);
    expect(t.session.sim.activeBlender).toBe(1);
  });

  it('switchBlender does nothing with one blender', () => {
    const t = setup();
    t.session.start();
    t.session.switchBlender();
    expect(t.session.sim.activeBlender).toBe(0);
    expect(t.session.toast).toBeNull();
  });

  it('serveSeat serves the waiting customer on that seat and shows the coins', () => {
    const t = setup();
    t.session.start();
    const c = t.untilCustomer();
    for (const id of c.order) t.session.addIngredient(id);
    t.session.blend();
    t.frames(100);
    expect(t.session.sim.blenders[0]!.status).toBe('ready');
    t.session.serveSeat(c.seat);
    const after = t.session.sim;
    expect(after.served).toBe(1);
    expect(after.coins).toBeGreaterThan(0);
    const pay = after.coins - after.tips;
    expect(t.session.toast).toBe(eventToast({ type: 'served', customerId: c.id, pay, tip: after.tips }));
    expect(t.session.toast).toMatch(/^\+\d+ เหรียญ/);
  });

  it('serveSeat on an empty seat does nothing', () => {
    const t = setup();
    t.session.start();
    const c = t.untilCustomer();
    t.session.addIngredient('banana');
    t.session.blend();
    t.frames(100);
    t.session.serveSeat(c.seat === 0 ? 1 : 0);
    expect(t.session.sim.served + t.session.sim.wrong).toBe(0);
    expect(t.session.sim.blenders[0]!.status).toBe('ready');
    expect(t.session.toast).toBeNull();
  });

  it('serveSeat ignores a customer who is already walking out', () => {
    const t = setup();
    t.session.start();
    const c = t.untilCustomer();
    for (let i = 0; i < 4; i++) t.session.addIngredient('ice');
    t.session.blend();
    t.frames(100);
    t.session.serveSeat(c.seat);
    expect(t.session.sim.customers.find((x) => x.id === c.id)?.phase).toBe('leaving');
    t.frame(1800);
    expect(t.session.toast).toBeNull();
    expect(t.session.sim.customers.some((x) => x.seat === c.seat)).toBe(true);
    t.session.serveSeat(c.seat);
    expect(t.session.sim.wrong).toBe(1);
    expect(t.session.toast).toBeNull();
  });

  it('serving the wrong drink shows the wrong-order toast', () => {
    const t = setup();
    t.session.start();
    const c = t.untilCustomer();
    for (let i = 0; i < 4; i++) t.session.addIngredient('ice');
    t.session.blend();
    t.frames(100);
    t.session.serve(c.id);
    expect(t.session.sim.wrong).toBe(1);
    expect(t.session.toast).toBe('ผิดออเดอร์! ลูกค้าเดินออกไป');
  });

  it('a customer who runs out of patience shows the timeout toast', () => {
    const t = setup();
    t.session.start();
    t.session.setTimeScale(20);
    for (let i = 0; i < 500 && t.session.sim.timedOut === 0; i++) t.frame();
    expect(t.session.sim.timedOut).toBe(1);
    expect(t.session.toast).toBe('ลูกค้ารอนานเกินไป เดินออกไปแล้ว');
  });

  it('ignores actions while paused', () => {
    const t = setup();
    t.session.start();
    t.session.pause();
    t.session.addIngredient('banana');
    t.session.blend();
    expect(t.session.sim.blenders[0]!.items).toEqual([]);
    expect(t.session.toast).toBeNull();
  });
});

describe('session — end of level', () => {
  it('submits the final counts exactly once, then shows the server answer', async () => {
    const t = setup();
    t.session.start();
    const c = t.untilCustomer();
    for (const id of c.order) t.session.addIngredient(id);
    t.session.blend();
    t.frames(100);
    t.session.serve(c.id);
    t.toTheEnd();

    const end = t.session.sim;
    expect(end.status).toBe('ended');
    expect(end.coins).toBeGreaterThan(0);
    expect(t.session.phase).toBe('saving');
    expect(t.submit).toHaveBeenCalledTimes(1);
    expect(t.submit).toHaveBeenCalledWith({ levelId: 1, coins: end.coins, served: end.served, wrong: end.wrong, timedOut: end.timedOut });

    await vi.waitFor(() => expect(t.session.phase).toBe('done'));
    expect(t.session.run).toEqual(answer({ levelId: 1, coins: end.coins, served: end.served, wrong: end.wrong, timedOut: end.timedOut }));
    expect(t.session.error).toBeNull();
    expect(t.pendingFrames()).toBe(0);

    t.frames(30);
    t.session.retrySave();
    expect(t.submit).toHaveBeenCalledTimes(1);
  });

  it('extra frames after the end never submit again', () => {
    const t = setup();
    t.session.start();
    const stray = t.peekFrame()!;
    t.toTheEnd();
    expect(t.submit).toHaveBeenCalledTimes(1);
    for (let i = 1; i <= 5; i++) stray(1_000_000 + i * 16);
    t.frames(5);
    expect(t.submit).toHaveBeenCalledTimes(1);
    expect(t.pendingFrames()).toBe(0);
  });

  it('a failed save shows the error; retrySave() submits again (not while saving)', async () => {
    let fail = true;
    const t = setup({
      submit: async (req) => {
        if (fail) throw new ApiFail(0, 'network', 'เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
        return answer(req);
      },
    });
    t.session.start();
    t.toTheEnd();
    await vi.waitFor(() => expect(t.session.phase).toBe('done'));
    expect(t.session.error).toBe('บันทึกผลไม่สำเร็จ — เชื่อมต่อเซิร์ฟเวอร์ไม่ได้');
    expect(t.session.error?.startsWith('บันทึกผลไม่สำเร็จ — ')).toBe(true);
    expect(t.session.run).toBeNull();

    fail = false;
    t.session.retrySave();
    expect(t.session.phase).toBe('saving');
    t.session.retrySave();
    expect(t.submit).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => expect(t.session.phase).toBe('done'));
    expect(t.session.error).toBeNull();
    expect(t.session.run?.passed).toBe(true);
    expect(t.submit.mock.calls[1]![0]).toEqual(t.submit.mock.calls[0]![0]);
  });

  it('a save error that is not an ApiFail still reads in Thai', async () => {
    const t = setup({ submit: async () => { throw new TypeError('Failed to fetch'); } });
    t.session.start();
    t.toTheEnd();
    await vi.waitFor(() => expect(t.session.phase).toBe('done'));
    expect(t.session.error).toBe('บันทึกผลไม่สำเร็จ — เซิร์ฟเวอร์ขัดข้อง ลองใหม่อีกครั้ง');
  });
});
