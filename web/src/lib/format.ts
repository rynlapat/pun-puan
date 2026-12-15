export function formatTime(ms: number): string {
  const total = Number.isFinite(ms) ? Math.ceil(Math.max(0, ms) / 1000) : 0;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString('th-TH');
}
