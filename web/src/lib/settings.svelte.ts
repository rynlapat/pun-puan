const KEY = 'pun-puan.settings.v1';
export interface Settings { lowGraphics: boolean }
function load(): Settings {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return { lowGraphics: v?.lowGraphics === true }; }
  catch { return { lowGraphics: false }; }
}
export const settings: Settings = $state(load());
export function setLowGraphics(on: boolean): void {
  settings.lowGraphics = on;
  localStorage.setItem(KEY, JSON.stringify({ lowGraphics: on }));
}
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export const motion: { reduced: boolean } = $state({ reduced: mq?.matches ?? false });
mq?.addEventListener('change', (e) => { motion.reduced = e.matches; });
