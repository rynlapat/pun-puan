import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { ERROR_TH } from '@pun-puan/shared';
import { buildApp } from './app';

describe('buildApp', () => {
  it('answers GET /api/health', async () => {
    const res = await buildApp().request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });

  it.each([
    ['GET', '/api/nope'],
    ['POST', '/api/nope'],
    ['GET', '/api'],
    ['GET', '/api/health/x'],
  ])('%s %s → 404 not_found with the Thai message', async (method, path) => {
    const res = await buildApp().request(path, { method });
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: 'not_found', message: ERROR_TH.not_found });
  });

  describe('with a built web app', () => {
    const dist = mkdtempSync(join(tmpdir(), 'pun-puan-web-'));
    mkdirSync(join(dist, 'assets'));
    writeFileSync(join(dist, 'index.html'), '<!doctype html><title>ปั่นป่วน!</title>');
    writeFileSync(join(dist, 'assets', 'app.js'), 'console.log(1)');
    afterAll(() => rmSync(dist, { recursive: true, force: true }));
    const app = buildApp({ webDist: dist });

    it('serves files from webDist', async () => {
      const res = await app.request('/assets/app.js');
      expect(res.status).toBe(200);
      expect(res.headers.get('content-type')).toMatch(/javascript/);
      expect(await res.text()).toBe('console.log(1)');
    });

    it('serves index.html at / and for unknown GET paths', async () => {
      for (const path of ['/', '/levels', '/a/b?x=1']) {
        const res = await app.request(path);
        expect(res.status, path).toBe(200);
        expect(await res.text(), path).toContain('ปั่นป่วน!');
      }
    });

    it('keeps JSON 404s for unknown /api paths', async () => {
      const res = await app.request('/api/nope');
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ error: 'not_found', message: ERROR_TH.not_found });
    });
  });

  it('serves no files when webDist is missing', async () => {
    const res = await buildApp({ webDist: join(tmpdir(), 'pun-puan-does-not-exist') }).request('/');
    expect(res.status).toBe(404);
  });
});
