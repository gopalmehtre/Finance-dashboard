const request = require('supertest');
const { app, setupTestDb, teardownTestDb } = require('./setup');

describe('Auth - POST /api/users/login', () => {
  beforeAll(async () => {
    await setupTestDb();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('should login with valid credentials and return a token', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ email: 'admin@test.com', password: 'admin123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.email).toBe('admin@test.com');
    expect(res.body.data.user.role).toBe('admin');
    // Password should not be returned
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('should reject invalid password', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ email: 'admin@test.com', password: 'wrongpassword' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should reject non-existent email', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ email: 'nobody@test.com', password: 'admin123' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should reject login with missing fields', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ email: '' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('should reject login with invalid email format', async () => {
    const res = await request(app)
      .post('/api/users/login')
      .send({ email: 'not-an-email', password: 'admin123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
