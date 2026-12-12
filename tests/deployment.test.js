import request from 'supertest';

import app from '../server/app.js';

describe('deployment origin policy', () => {
  test('allows the configured local frontend origin with credentials', async () => {
    const response = await request(app)
      .get('/')
      .set('Origin', 'http://localhost:5173');

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(
      'http://localhost:5173'
    );
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['strict-transport-security']).toContain('max-age=');
  });

  test('rejects state-changing requests from an unconfigured origin', async () => {
    const response = await request(app)
      .post('/api/auth/logout')
      .set('Origin', 'https://untrusted.example');

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('Request origin is not allowed.');
  });
});
