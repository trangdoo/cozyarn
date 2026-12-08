import request from 'supertest';
import { createApp } from '../src/app';

describe('Auth & CSRF Guards (P3)', () => {
  const app = createApp({ checkDb: async () => true });

  it('blocks unauthenticated access to /api/v1/auth/me with 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('UNAUTHORIZED');
  });

  it('blocks cross-origin CSRF attempts on POST /api/v1/auth/refresh with 403', async () => {
    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .set('Origin', 'https://evil-site.example');

    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
  });
});
