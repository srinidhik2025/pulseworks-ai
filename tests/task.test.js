
import request from 'supertest';

import app from '../server/app.js';
import User from '../server/models/User.js';
import Task from '../server/models/Task.js';

import {
  connectTestDB,
  clearTestDB,
  closeTestDB
} from './testSetup.js';

process.env.JWT_SECRET = 'pulseworks_test_secret_123456789';

const testUser = {
  name: 'Task Tester',
  email: 'tasktester@example.com',
  password: 'TestPassword123'
};

const taskData = {
  title: 'Automated Testing Task',
  description: 'Testing PulseWorks CRUD APIs',
  priority: 'High',
  status: 'To do',
  dueDate: '2027-01-15T00:00:00.000Z',
  assignee: 'Task Tester',
  tag: 'Testing'
};

let cookie;

const loginUser = async (role = 'member') => {
  await request(app)
    .post('/api/auth/register')
    .send(testUser);

  if (role === 'admin') {
    await User.findOneAndUpdate(
      { email: testUser.email },
      { role: 'admin' }
    );
  }

  const response = await request(app)
    .post('/api/auth/login')
    .send({
      email: testUser.email,
      password: testUser.password
    });

  cookie = response.headers['set-cookie']
    .find(value => value.startsWith('pw_token='))
    .split(';')[0];

  return cookie;
};

beforeAll(async () => {
  await connectTestDB();
});

afterEach(async () => {
  await clearTestDB();
});

afterAll(async () => {
  await closeTestDB();
});

describe('PulseWorks Task CRUD API', () => {
  test('POST /api/tasks - should reject unauthenticated requests', async () => {
    const response = await request(app)
      .post('/api/tasks')
      .send(taskData);

    expect(response.status).toBe(401);
  });

  test('POST /api/tasks - should create a task', async () => {
    await loginUser();

    const response = await request(app)
      .post('/api/tasks')
      .set('Cookie', cookie)
      .send(taskData);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe(taskData.title);

    const task = await Task.findOne({
      title: taskData.title
    });

    expect(task).not.toBeNull();
  });

  test('POST document questions - should require authentication', async () => {
    const response = await request(app)
      .post(
        '/api/tasks/000000000000000000000000/attachments/000000000000000000000000/questions'
      )
      .send({ question: 'What is the delivery date?' });

    expect(response.status).toBe(401);
  });

  test('POST document questions - should reject questions over 1000 characters', async () => {
    await loginUser();

    const response = await request(app)
      .post(
        '/api/tasks/000000000000000000000000/attachments/000000000000000000000000/questions'
      )
      .set('Cookie', cookie)
      .send({ question: 'x'.repeat(1001) });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/1 to 1000 characters/);
  });

  test('POST document questions - should reject image attachments', async () => {
    await loginUser();

    const task = await Task.create({
      ...taskData,
      attachments: [{
        url: 'https://example.com/image.png',
        publicId: 'image',
        originalName: 'image.png',
        mimeType: 'image/png',
        size: 10
      }]
    });
    const attachment = task.attachments[0];

    const response = await request(app)
      .post(`/api/tasks/${task._id}/attachments/${attachment._id}/questions`)
      .set('Cookie', cookie)
      .send({ question: 'What is in this image?' });

    expect(response.status).toBe(415);
    expect(response.body.message).toMatch(/PDF, DOCX and TXT/);
  });

  test('GET /api/tasks - should return all tasks', async () => {
    await loginUser();

    await Task.create(taskData);

    const response = await request(app)
      .get('/api/tasks')
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.count).toBe(1);
    expect(response.body.data).toHaveLength(1);
  });

  test('GET /api/tasks/:id - should return a single task', async () => {
    await loginUser();

    const task = await Task.create(taskData);

    const response = await request(app)
      .get(`/api/tasks/${task._id}`)
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.title).toBe(taskData.title);
  });

  test('GET /api/tasks/:id - should reject an invalid ID', async () => {
    await loginUser();

    const response = await request(app)
      .get('/api/tasks/invalid-id')
      .set('Cookie', cookie);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test('PATCH /api/tasks/:id - should update a task', async () => {
    await loginUser();

    const task = await Task.create(taskData);

    const response = await request(app)
      .patch(`/api/tasks/${task._id}`)
      .set('Cookie', cookie)
      .send({
        status: 'In progress',
        priority: 'Medium'
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.status).toBe('In progress');
    expect(response.body.data.priority).toBe('Medium');
  });

  test('PATCH /api/tasks/:id - should reject invalid task fields', async () => {
    await loginUser();

    const task = await Task.create(taskData);

    const response = await request(app)
      .patch(`/api/tasks/${task._id}`)
      .set('Cookie', cookie)
      .send({
        unknownField: 'Not allowed'
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test('DELETE /api/tasks/:id - should prevent members from deleting tasks', async () => {
    await loginUser('member');

    const task = await Task.create(taskData);

    const response = await request(app)
      .delete(`/api/tasks/${task._id}`)
      .set('Cookie', cookie);

    expect(response.status).toBe(403);

    expect(
      await Task.findById(task._id)
    ).not.toBeNull();
  });

  test('DELETE /api/tasks/:id - should allow admins to delete tasks', async () => {
    await loginUser('admin');

    const task = await Task.create(taskData);

    const response = await request(app)
      .delete(`/api/tasks/${task._id}`)
      .set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(
      await Task.findById(task._id)
    ).toBeNull();
  });
});
