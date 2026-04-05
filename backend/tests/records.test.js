const request = require('supertest');
const { app, setupTestDb, teardownTestDb } = require('./setup');

let adminToken, analystToken, viewerToken;
let testIds;

// Helper to login and get token
const login = async (email, password) => {
  const res = await request(app)
    .post('/api/users/login')
    .send({ email, password });
  return res.body.data.token;
};

describe('Records API', () => {
  beforeAll(async () => {
    testIds = await setupTestDb();
    adminToken = await login('admin@test.com', 'admin123');
    analystToken = await login('analyst@test.com', 'analyst123');
    viewerToken = await login('viewer@test.com', 'viewer123');
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  // --- GET /api/records ---
  describe('GET /api/records', () => {
    it('should return records for authenticated user', async () => {
      const res = await request(app)
        .get('/api/records')
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.records).toBeInstanceOf(Array);
      expect(res.body.data.total).toBeGreaterThanOrEqual(0);
      expect(res.body.data.page).toBeDefined();
      expect(res.body.data.totalPages).toBeDefined();
    });

    it('should reject unauthenticated request', async () => {
      const res = await request(app).get('/api/records');

      expect(res.status).toBe(401);
    });

    it('should support filtering by type', async () => {
      const res = await request(app)
        .get('/api/records?type=income')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      res.body.data.records.forEach(r => {
        expect(r.type).toBe('income');
      });
    });

    it('should support pagination', async () => {
      const res = await request(app)
        .get('/api/records?page=1&limit=1')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.records.length).toBeLessThanOrEqual(1);
    });
  });

  // --- POST /api/records ---
  describe('POST /api/records', () => {
    it('should allow admin to create a record', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          amount: 10000,
          type: 'income',
          category: 'freelance',
          date: '2025-02-01',
          note: 'Freelance project',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.amount).toBe('10000.00');
      expect(res.body.data.type).toBe('income');
    });

    it('should allow analyst to create a record', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${analystToken}`)
        .send({
          amount: 500,
          type: 'expense',
          category: 'transport',
          date: '2025-02-05',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
    });

    it('should reject viewer from creating a record', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({
          amount: 100,
          type: 'expense',
          category: 'food',
          date: '2025-02-01',
        });

      expect(res.status).toBe(403);
    });

    it('should reject record with negative amount', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          amount: -100,
          type: 'expense',
          category: 'food',
          date: '2025-02-01',
        });

      expect(res.status).toBe(400);
    });

    it('should reject record with invalid type', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          amount: 100,
          type: 'refund',
          category: 'food',
          date: '2025-02-01',
        });

      expect(res.status).toBe(400);
    });

    it('should reject record with missing required fields', async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 100 });

      expect(res.status).toBe(400);
    });
  });

  // --- PUT /api/records/:id ---
  describe('PUT /api/records/:id', () => {
    let analystRecordId;

    beforeAll(async () => {
      // Create a record by analyst
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ amount: 300, type: 'expense', category: 'entertainment', date: '2025-03-01' });
      analystRecordId = res.body.data.id;
    });

    it('should allow analyst to update their own record', async () => {
      const res = await request(app)
        .put(`/api/records/${analystRecordId}`)
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ amount: 350 });

      expect(res.status).toBe(200);
      expect(res.body.data.amount).toBe('350.00');
    });

    it('should allow admin to update any record', async () => {
      const res = await request(app)
        .put(`/api/records/${analystRecordId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ note: 'Updated by admin' });

      expect(res.status).toBe(200);
    });

    it('should reject viewer from updating a record', async () => {
      const res = await request(app)
        .put(`/api/records/${analystRecordId}`)
        .set('Authorization', `Bearer ${viewerToken}`)
        .send({ amount: 999 });

      expect(res.status).toBe(403);
    });
  });

  // --- DELETE /api/records/:id ---
  describe('DELETE /api/records/:id', () => {
    let recordToDelete;

    beforeAll(async () => {
      const res = await request(app)
        .post('/api/records')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 100, type: 'expense', category: 'other', date: '2025-04-01' });
      recordToDelete = res.body.data.id;
    });

    it('should reject viewer from deleting', async () => {
      const res = await request(app)
        .delete(`/api/records/${recordToDelete}`)
        .set('Authorization', `Bearer ${viewerToken}`);

      expect(res.status).toBe(403);
    });

    it('should allow admin to soft-delete a record', async () => {
      const res = await request(app)
        .delete(`/api/records/${recordToDelete}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
    });

    it('should not find soft-deleted record', async () => {
      const res = await request(app)
        .get(`/api/records/${recordToDelete}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(404);
    });
  });
});
