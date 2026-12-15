import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveStatic } from '@hono/node-server/serve-static';
import { Hono } from 'hono';
import { ERROR_TH } from '@pun-puan/shared';
import { openDb, type Db } from './db';
import { registerRoutes } from './routes';

export interface AppDeps {
  db?: Db;
  now?: () => string;
  webDist?: string | null;
}

export function buildApp(deps: AppDeps = {}): Hono {
  const app = new Hono();
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: 'internal', message: ERROR_TH.internal }, 500);
  });

  app.get('/api/health', (c) => c.json({ ok: true }));
  registerRoutes(app, deps.db ?? openDb(':memory:', { now: deps.now }));
  app.all('/api/*', (c) => c.json({ error: 'not_found', message: ERROR_TH.not_found }, 404));

  const dist = deps.webDist;
  if (dist && existsSync(join(dist, 'index.html'))) {
    app.use('*', serveStatic({ root: dist }));
    app.get('*', serveStatic({ root: dist, path: 'index.html' }));
  }
  return app;
}

export const defaultWebDist = (): string => fileURLToPath(new URL('../../web/dist', import.meta.url));
