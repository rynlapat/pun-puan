import {
  ERROR_TH, SIM,
  addIngredient as simAddIngredient, blend as simBlend, createSim, equipmentStats, mulberry32,
  ownedIngredients, selectBlender as simSelectBlender, serve as simServe, step, trash as simTrash,
  type ActionResult, type IngredientId, type LevelDef, type Profile, type RunReq, type RunRes,
  type SimConfig, type SimEvent, type SimState,
} from '@pun-puan/shared';
import { ApiFail } from './api';
import { eventToast, rejectToast } from './toasts';

export interface SessionDeps {
  now: () => number; raf: (cb: (t: number) => void) => number; cancelRaf: (id: number) => void;
  submit: (req: RunReq) => Promise<RunRes>; seed: number;
  doc?: { hidden: boolean; addEventListener(t: 'visibilitychange', f: () => void): void; removeEventListener(t: 'visibilitychange', f: () => void): void };
}
export interface Session {
  readonly sim: SimState; readonly paused: boolean; readonly toast: string | null;
  readonly phase: 'playing' | 'saving' | 'done'; readonly run: RunRes | null; readonly error: string | null;
  start(): void; stop(): void; pause(): void; resume(): void; togglePause(): void;
  addIngredient(id: IngredientId): void; blend(): void; trash(): void; selectBlender(i: number): void;
  switchBlender(): void; serve(customerId: number): void; serveSeat(seat: number): void; tapBlender(i: number): void;
  retrySave(): void; setTimeScale(n: number): void;
}

const TOAST_MS = 1800;
const MAX_TIME_SCALE = 20;

export function createSession(level: LevelDef, profile: Profile, deps: SessionDeps): Session {
  const eq = equipmentStats(profile.owned);
  const config: SimConfig = {
    level, ingredients: ownedIngredients(profile.owned),
    blendMs: eq.blendMs, blenders: eq.blenders, patienceBonus: eq.patienceBonus,
  };
  const rng = mulberry32(deps.seed);

  let sim = $state.raw<SimState>(createSim(config));
  let paused = $state(false);
  let phase = $state<'playing' | 'saving' | 'done'>('playing');
  let run = $state.raw<RunRes | null>(null);
  let error = $state<string | null>(null);
  let toastText = $state<string | null>(null);
  let toastUntil = 0;

  let started = false;
  let stopped = false;
  let submitted = false;
  let frameId: number | null = null;
  let last = 0;
  let timeScale = 1;

  function showToast(text: string | null): void {
    if (text === null) return;
    toastText = text;
    toastUntil = deps.now() + TOAST_MS;
  }

  function onEvents(events: readonly SimEvent[]): void {
    for (const e of events) showToast(eventToast(e));
  }

  function act(result: (s: SimState) => ActionResult): void {
    if (stopped || paused || phase !== 'playing') return;
    const r = result(sim);
    if (r.ok) {
      sim = r.state;
      onEvents(r.events);
    } else {
      showToast(rejectToast(r.reason));
    }
  }

  function frame(t: number): void {
    frameId = null;
    if (stopped || sim.status === 'ended') return;
    const now = Number.isFinite(t) ? t : deps.now();
    if (!paused) {
      const real = Math.min(Math.max(now - last, 0), SIM.maxDtMs);
      let left = real * timeScale;
      let s = sim;
      const events: SimEvent[] = [];
      while (left > 1e-6 && s.status === 'playing') {
        const dt = Math.min(left, SIM.maxDtMs);
        const r = step(s, dt, rng);
        s = r.state;
        events.push(...r.events);
        left -= dt;
      }
      if (s !== sim) {
        sim = s;
        onEvents(events);
      }
    }
    last = now;
    if (toastText !== null && deps.now() >= toastUntil) toastText = null;
    if (sim.status === 'ended') {
      finish();
      return;
    }
    frameId = deps.raf(frame);
  }

  function finish(): void {
    if (submitted) return;
    submitted = true;
    toastText = null;
    save();
  }

  function save(): void {
    const req: RunReq = { levelId: level.id, coins: sim.coins, served: sim.served, wrong: sim.wrong, timedOut: sim.timedOut };
    phase = 'saving';
    error = null;
    let pending: Promise<RunRes>;
    try {
      pending = deps.submit(req);
    } catch (e) {
      pending = Promise.reject(e);
    }
    pending.then(
      (res) => {
        run = res;
        phase = 'done';
      },
      (fail: unknown) => {
        error = `บันทึกผลไม่สำเร็จ — ${fail instanceof ApiFail ? fail.message : ERROR_TH.internal}`;
        phase = 'done';
      },
    );
  }

  function onVisibility(): void {
    if (deps.doc?.hidden) session.pause();
  }

  const session: Session = {
    get sim() { return sim; },
    get paused() { return paused; },
    get toast() { return toastText !== null && deps.now() < toastUntil ? toastText : null; },
    get phase() { return phase; },
    get run() { return run; },
    get error() { return error; },

    start() {
      if (started || stopped) return;
      started = true;
      last = deps.now();
      deps.doc?.addEventListener('visibilitychange', onVisibility);
      frameId = deps.raf(frame);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      if (frameId !== null) deps.cancelRaf(frameId);
      frameId = null;
      deps.doc?.removeEventListener('visibilitychange', onVisibility);
    },
    pause() {
      if (stopped || phase !== 'playing') return;
      paused = true;
    },
    resume() {
      if (!paused) return;
      paused = false;
      last = deps.now();
    },
    togglePause() {
      if (paused) session.resume();
      else session.pause();
    },

    addIngredient(id) { act((s) => simAddIngredient(s, id)); },
    blend() { act(simBlend); },
    trash() { act(simTrash); },
    selectBlender(i) { act((s) => simSelectBlender(s, i)); },
    switchBlender() {
      if (sim.blenders.length === 2) act((s) => simSelectBlender(s, 1 - s.activeBlender));
    },
    serve(customerId) { act((s) => simServe(s, customerId)); },
    serveSeat(seat) {
      const c = sim.customers.find((x) => x.seat === seat && x.phase === 'waiting');
      if (c) act((s) => simServe(s, c.id));
    },
    tapBlender(i) {
      if (i !== sim.activeBlender) act((s) => simSelectBlender(s, i));
      else act(simBlend);
    },

    retrySave() {
      if (!submitted || phase !== 'done' || run !== null) return;
      save();
    },
    setTimeScale(n) {
      timeScale = Number.isFinite(n) ? Math.min(MAX_TIME_SCALE, Math.max(1, Math.round(n))) : 1;
    },
  };
  return session;
}
