import request from 'supertest';
import { createApp } from '../src/app';

describe('System Health & Error Conventions (P1)', () => {
  it('GET /api/v1/health returns ok with X-Request-Id', async () => {
    const app = createApp({ checkDb: async () => true });
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('cozyarn-api');
  });

  it('GET /api/v1/ready returns 200 when MySQL check passes and 503 when down', async () => {
    const okApp = createApp({ checkDb: async () => true });
    const okRes = await request(okApp).get('/api/v1/ready');
    expect(okRes.status).toBe(200);
    expect(okRes.body.status).toBe('ready');

    const downApp = createApp({ checkDb: async () => false });
    const downRes = await request(downApp).get('/api/v1/ready');
    expect(downRes.status).toBe(503);
    expect(downRes.body.status).toBe('not_ready');
    expect(downRes.body.checks.mysql).toBe('down');
  });

  it('returns standardized 404 JSON error without stack trace', async () => {
    const app = createApp({ checkDb: async () => true });
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual(
      expect.objectContaining({
        code: 'NOT_FOUND',
        requestId: expect.any(String),
      }),
    );
    expect(res.body.stack).toBeUndefined();
  });
});
