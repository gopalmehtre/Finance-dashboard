require('dotenv').config();
const app = require('../src/app');
const pool = require('../src/config/db');
const bcrypt = require('bcryptjs');

/**
 * Helper to clean and seed test data before each test suite
 * Only removes test-specific data (emails ending in @test.com)
 * so that demo seed users are not affected.
 */
const setupTestDb = async () => {
  // Clean only test data (not seed/demo users)
  await pool.query(`DELETE FROM records WHERE created_by IN (SELECT id FROM users WHERE email LIKE '%@test.com')`);
  await pool.query(`DELETE FROM users WHERE email LIKE '%@test.com'`);

  // Seed test users
  const adminHash = await bcrypt.hash('admin123', 10);
  const analystHash = await bcrypt.hash('analyst123', 10);
  const viewerHash = await bcrypt.hash('viewer123', 10);

  const adminResult = await pool.query(
    `INSERT INTO users (name, email, password, role, status)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    ['Test Admin', 'admin@test.com', adminHash, 'admin', 'active']
  );

  const analystResult = await pool.query(
    `INSERT INTO users (name, email, password, role, status)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    ['Test Analyst', 'analyst@test.com', analystHash, 'analyst', 'active']
  );

  const viewerResult = await pool.query(
    `INSERT INTO users (name, email, password, role, status)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    ['Test Viewer', 'viewer@test.com', viewerHash, 'viewer', 'active']
  );

  // Seed test records
  const adminId = adminResult.rows[0].id;
  const analystId = analystResult.rows[0].id;

  await pool.query(
    `INSERT INTO records (amount, type, category, date, note, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [50000, 'income', 'salary', '2025-01-15', 'Monthly salary', adminId]
  );

  await pool.query(
    `INSERT INTO records (amount, type, category, date, note, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [2000, 'expense', 'food', '2025-01-20', 'Groceries', analystId]
  );

  return {
    adminId,
    analystId,
    viewerId: viewerResult.rows[0].id,
  };
};

/**
 * Close DB pool after all tests
 */
const teardownTestDb = async () => {
  await pool.end();
};

module.exports = { app, pool, setupTestDb, teardownTestDb };
