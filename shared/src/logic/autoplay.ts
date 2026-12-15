import { SIM } from '../catalogue';
import type { ActionResult, Customer, SimConfig, SimState } from '../sim-types';
import { mulberry32 } from './rng';
import { addIngredient, blend, createSim, selectBlender, serve, step, trash } from './sim';

export interface AutoplayOpts { tapMs: number; skip?: (c: Customer) => boolean }

export function autoplay(config: SimConfig, seed: number, opts: AutoplayOpts): SimState {
  const rng = mulberry32(seed);
  let s = createSim(config);
  const ended = (): boolean => s.status === 'ended';
  const tick = (ms: number): void => { s = step(s, ms, rng).state; };
  const wait = (ms: number): void => {
    for (let left = ms; left > 0 && !ended(); left -= SIM.maxDtMs) tick(Math.min(SIM.maxDtMs, left));
  };
  const act = (r: ActionResult): boolean => {
    if (r.ok) s = r.state;
    return r.ok;
  };

  while (!ended()) {
    const startMs = s.timeMs;
    const target = nextCustomer(s, opts.skip);
    if (!target) {
      tick(SIM.maxDtMs);
      continue;
    }
    for (const id of target.order) {
      act(addIngredient(s, id));
      wait(opts.tapMs);
    }
    act(blend(s));
    if (s.activeBlender !== 0) act(selectBlender(s, 0));
    while (!ended() && s.blenders[0]!.status === 'blending') tick(SIM.maxDtMs);
    wait(opts.tapMs);
    if (ended()) break;
    const stillWaiting = s.customers.some((c) => c.id === target.id && c.phase === 'waiting');
    if (!(stillWaiting && act(serve(s, target.id)))) act(trash(s));
    if (s.timeMs === startMs) tick(SIM.maxDtMs);
  }
  return s;
}

function nextCustomer(s: SimState, skip: AutoplayOpts['skip']): Customer | undefined {
  let best: Customer | undefined;
  for (const c of s.customers) {
    if (c.phase !== 'waiting' || skip?.(c)) continue;
    if (!best || c.leftMs < best.leftMs) best = c;
  }
  return best;
}
