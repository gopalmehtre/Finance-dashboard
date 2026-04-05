const request = require('supertest');
const { app, setupTestDb, teardownTestDb } = require('./setup');

let adminToken;

const login = async (email, password) => {
  const res = await request(app)
    .post('/api/users/login')
    .send({ email, password });
  return res.body.data.token;
};

describe('Summary APIs', () => {
  beforeAll(async () => {
    await setupTestDb();
    adminToken = await login('admin@test.com', 'admin123');
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('should reject unauthenticated access', async () => {
    const res = await request(app).get('/api/summary/overview');
    expect(res.status).toBe(401);
  });

  describe('GET /api/summary/overview', () => {
    it('should return income, expense, and balance totals', async () => {
      const res = await request(app)
        .get('/api/summary/overview')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveProperty('totalIncome');
      expect(res.body.data).toHaveProperty('totalExpense');
      expect(res.body.data).toHaveProperty('netBalance');
      expect(res.body.data).toHaveProperty('totalRecords');
      expect(res.body.data).toHaveProperty('incomeCount');
      expect(res.body.data).toHaveProperty('expenseCount');
      expect(typeof res.body.data.totalIncome).toBe('number');
    });
  });

  describe('GET /api/summary/category-wise', () => {
    it('should return category breakdown', async () => {
      const res = await request(app)
        .get('/api/summary/category-wise')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      if (res.body.data.length > 0) {
        expect(res.body.data[0]).toHaveProperty('category');
        expect(res.body.data[0]).toHaveProperty('type');
        expect(res.body.data[0]).toHaveProperty('total');
      }
    });
  });

  describe('GET /api/summary/monthly-trend', () => {
    it('should return monthly trend data', async () => {
      const res = await request(app)
        .get('/api/summary/monthly-trend?year=2025')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      if (res.body.data.length > 0) {
        expect(res.body.data[0]).toHaveProperty('month');
        expect(res.body.data[0]).toHaveProperty('income');
        expect(res.body.data[0]).toHaveProperty('expense');
        expect(res.body.data[0]).toHaveProperty('net');
      }
    });
  });

  describe('GET /api/summary/weekly-trend', () => {
    it('should return weekly trend data', async () => {
      const res = await request(app)
        .get('/api/summary/weekly-trend')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
    });
  });

  describe('GET /api/summary/recent-activity', () => {
    it('should return recent records', async () => {
      const res = await request(app)
        .get('/api/summary/recent-activity?limit=5')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.data.length).toBeLessThanOrEqual(5);
    });
  });

  describe('GET /api/summary/top-categories', () => {
    it('should return top expense categories', async () => {
      const res = await request(app)
        .get('/api/summary/top-categories?type=expense&limit=3')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.data.length).toBeLessThanOrEqual(3);
    });
  });
});
