import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { buildApp, defaultWebDist } from './app';
import { openDb } from './db';

const DEFAULT_PORT = 8801;

function readPort(raw: string | undefined): number | null {
  const s = (raw ?? '').trim();
  if (s === '') return DEFAULT_PORT;
  if (!/^\d{1,5}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= 65535 ? n : null;
}

const port = readPort(process.env.PORT);
if (port === null) {
  console.error('PORT ไม่ถูกต้อง');
  process.exit(1);
}

const dbFile = process.env.PUN_PUAN_DB || fileURLToPath(new URL('../data/pun-puan.sqlite', import.meta.url));
const db = openDb(dbFile);

const app = buildApp({ db, webDist: defaultWebDist() });
const server = serve({ fetch: app.fetch, port, hostname: '127.0.0.1' }, (info) => {
  console.log(`ปั่นป่วน! server on http://127.0.0.1:${info.port}`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') console.error(`พอร์ต ${port} ถูกใช้อยู่ — ตั้ง PORT=<พอร์ตอื่น> แล้วลองใหม่`);
  else console.error(err);
  process.exit(1);
});

let stopping = false;
const stop = () => {
  if (stopping) return;
  stopping = true;
  server.close(() => { db.close(); process.exit(0); });
  setTimeout(() => { db.close(); process.exit(0); }, 2000).unref();
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
