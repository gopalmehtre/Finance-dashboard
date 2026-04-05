const request = require('supertest');
const { app, setupTestDb, teardownTestDb } = require('./setup');

let adminToken, analystToken, viewerToken;

const login = async (email, password) => {
  const res = await request(app)
    .post('/api/users/login')
    .send({ email, password });
  return res.body.data.token;
};

describe('Access Control (RBAC)', () => {
  beforeAll(async () => {
    await setupTestDb();
    adminToken = await login('admin@test.com', 'admin123');
    analystToken = await login('analyst@test.com', 'analyst123');
    viewerToken = await login('viewer@test.com', 'viewer123');
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  // --- User management: Admin only ---
  describe('User Management - Admin Only', () => {
    it('admin should access user list', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.users).toBeInstanceOf(Array);
    });

    it('analyst should NOT access user list', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${analystToken}`);

      expect(res.status).toBe(403);
    });

    it('viewer should NOT access user list', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(res.status).toBe(403);
    });

    it('admin should create a new user', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'New User',
          email: 'newuser@test.com',
          password: 'password123',
          role: 'viewer',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.email).toBe('newuser@test.com');
    });

    it('analyst should NOT create a user', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${analystToken}`)
        .send({
          name: 'Blocked User',
          email: 'blocked@test.com',
          password: 'password123',
        });

      expect(res.status).toBe(403);
    });

    it('viewer should NOT create a user', async () => {
      const res = await request(app)
        .post('/api/users')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          name: 'Blocked User',
          email: 'blocked2@test.com',
          password: 'password123',
        });

      expect(res.status).toBe(403);
    });
  });

  // --- Record creation: Admin + Analyst only ---
  describe('Record Creation - Admin & Analyst Only', () => {
    it('admin can create records', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 1000, type: 'income', category: 'salary', date: '2025-01-01' });

      expect(res.status).toBe(201);
    });

    it('analyst can create records', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ amount: 500, type: 'expense', category: 'food', date: '2025-01-01' });

      expect(res.status).toBe(201);
    });

    it('viewer CANNOT create records', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ amount: 100, type: 'expense', category: 'food', date: '2025-01-01' });

      expect(res.status).toBe(403);
    });
  });

  // --- Record viewing: All roles ---
  describe('Record Viewing - All Roles', () => {
    it('viewer can view records', async () => {
      const res = await request(app)
        .get('/api/records')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
    });

    it('analyst can view records', async () => {
      const res = await request(app)
        .get('/api/records')
        .set('Authorization', `Bearer ${analystToken}`);

      expect(res.status).toBe(200);
    });
  });

  // --- Dashboard: All roles ---
  describe('Dashboard Summary - All Roles', () => {
    it('viewer can access dashboard summary', async () => {
      const res = await request(app)
        .get('/api/summary/overview')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
    });

    it('analyst can access dashboard summary', async () => {
      const res = await request(app)
        .get('/api/summary/overview')
        .set('Authorization', `Bearer ${analystToken}`);

      expect(res.status).toBe(200);
    });
  });

  // --- Unauthenticated access ---
  describe('Unauthenticated Access - Blocked', () => {
    it('should block records without token', async () => {
      const res = await request(app).get('/api/records');
      expect(res.status).toBe(401);
    });

    it('should block summary without token', async () => {
      const res = await request(app).get('/api/summary/overview');
      expect(res.status).toBe(401);
    });

    it('should block users without token', async () => {
      const res = await request(app).get('/api/users');
      expect(res.status).toBe(401);
    });

    it('should reject invalid token', async () => {
      const res = await request(app)
        .get('/api/records')
        .set('Authorization', 'Bearer invalid.token.here');

      expect(res.status).toBe(401);
    });
  });
});
