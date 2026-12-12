
import request from 'supertest';

import app from '../server/app.js';
import User from '../server/models/User.js';

import {
  connectTestDB,
  clearTestDB,
  closeTestDB
} from './testSetup.js';

process.env.JWT_SECRET = 'pulseworks_test_secret_123456789';

beforeAll(async () => {
  await connectTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe('PulseWorks Authentication API', () => {
  const testUser = {
    name: 'Test User',
    email: 'testuser@example.com',
    password: 'TestPassword123'
  };

  test('POST /api/auth/register - should register a new user', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    const user = await User.findOne({
      email: testUser.email
    });

    expect(user).not.toBeNull();
    expect(user.name).toBe(testUser.name);
    expect(user.role).toBe('member');
  });

  test('POST /api/auth/register - should reject duplicate email', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testUser);

    const response = await request(app)
      .post('/api/auth/register')
      .send(testUser);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  test('POST /api/auth/register - should reject invalid data', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'A',
        email: 'invalid-email',
        password: '123'
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test('POST /api/auth/login - should login with correct credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testUser);

    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';

    try {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: testUser.email,
          password: testUser.password
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.headers['set-cookie']).toBeDefined();
      expect(
        response.headers['set-cookie'].some(cookie =>
          cookie.includes('pw_token=') &&
          cookie.includes('SameSite=None') &&
          cookie.includes('Secure')
        )
      ).toBe(true);
    } finally {
      if (previousNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = previousNodeEnv;
      }
    }
  });

  test('POST /api/auth/login - should reject incorrect credentials', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testUser);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: 'WrongPassword123'
      });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  test('GET /api/auth/me - should reject unauthenticated users', async () => {
    const response = await request(app)
      .get('/api/auth/me');

    expect(response.status).toBe(401);
  });

  test('GET /api/auth/me - should return logged-in user', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testUser);

    const loginResponse = await request(app)
      .post('/api/auth/login')
      .send({
        email: testUser.email,
        password: testUser.password
      });

    const cookie = loginResponse.headers['set-cookie']
      .find(value => value.startsWith('pw_token='))
      .split(';')[0];

    const response = await request(app)
      .get('/api/auth/me')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  test('POST /api/auth/logout - should clear authentication cookie', async () => {
    const response = await request(app)
      .post('/api/auth/logout');

    expect(response.status).toBe(200);
    expect(response.headers['set-cookie']).toBeDefined();
  });
});
