import request from 'supertest';
import { createApp } from '../src/app';

describe('Security & Authorization Regression Suite (P11)', () => {
  const app = createApp({ checkDb: async () => true });

  it('sets Helmet security headers and hides X-Powered-By', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('blocks unauthenticated requests across all protected domains', async () => {
    const protectedEndpoints = [
      { method: 'get' as const, path: '/api/v1/cart' },
      { method: 'get' as const, path: '/api/v1/orders' },
      { method: 'get' as const, path: '/api/v1/threads' },
      { method: 'get' as const, path: '/api/v1/notifications' },
      { method: 'get' as const, path: '/api/v1/admin/dashboard' },
      { method: 'post' as const, path: '/api/v1/agent/approvals/apr_123/approve' },
    ];

    for (const ep of protectedEndpoints) {
      const res = await request(app)[ep.method](ep.path);
      expect(res.status).toBe(401);
      expect(res.body.code).toBe('UNAUTHORIZED');
      expect(res.body.stack).toBeUndefined();
    }
  });

  it('rejects SePay webhook without valid Apikey header', async () => {
    const res = await request(app)
      .post('/api/v1/webhooks/sepay')
      .send({ id: 'tx-unauth', transferType: 'in', transferAmount: 100000 });
    expect(res.status).toBe(401);
  });
});
