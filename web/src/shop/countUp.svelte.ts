import { untrack } from 'svelte';
import { motion } from '../lib/settings.svelte';

export function countUp(get: () => number, ms = 700): { readonly current: number } {
  let shown = $state(untrack(get));
  $effect(() => {
    const to = get();
    const from = untrack(() => shown);
    if (from === to) return;
    if (motion.reduced || typeof requestAnimationFrame !== 'function') {
      shown = to;
      return;
    }
    const t0 = performance.now();
    let raf = requestAnimationFrame(function step() {
      const k = Math.min(1, (performance.now() - t0) / ms);
      shown = from + (to - from) * (1 - (1 - k) ** 3);
      if (k < 1) raf = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(raf);
  });
  return {
    get current() {
      return shown;
    },
  };
}
