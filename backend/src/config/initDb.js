const pool = require('./db');
const bcrypt = require('bcryptjs');

const initDb = async () => {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // Create users table
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(150) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'analyst', 'viewer')),
        status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Create records table
    await client.query(`
      CREATE TABLE IF NOT EXISTS records (
        id SERIAL PRIMARY KEY,
        amount NUMERIC(12, 2) NOT NULL,
        type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
        category VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        note TEXT,
        created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        is_deleted BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    // Seed default admin user
    const existing = await client.query(`SELECT id FROM users WHERE email = 'admin@finance.com'`);
    if (existing.rows.length === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await client.query(`
        INSERT INTO users (name, email, password, role, status)
        VALUES ($1, $2, $3, $4, $5)
      `, ['Super Admin', 'admin@finance.com', hashedPassword, 'admin', 'active']);

      const analystHash = await bcrypt.hash('analyst123', 10);
      await client.query(`
        INSERT INTO users (name, email, password, role, status)
        VALUES ($1, $2, $3, $4, $5)
      `, ['Jane Analyst', 'analyst@finance.com', analystHash, 'analyst', 'active']);

      const viewerHash = await bcrypt.hash('viewer123', 10);
      await client.query(`
        INSERT INTO users (name, email, password, role, status)
        VALUES ($1, $2, $3, $4, $5)
      `, ['Bob Viewer', 'viewer@finance.com', viewerHash, 'viewer', 'active']);

      console.log('🌱 Seeded default users:');
      console.log('   admin@finance.com / admin123 (Admin)');
      console.log('   analyst@finance.com / analyst123 (Analyst)');
      console.log('   viewer@finance.com / viewer123 (Viewer)');
    }

    await client.query('COMMIT');
    console.log('✅ Database initialized successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('❌ DB init failed:', err.message);
    throw err;
  } finally {
    client.release();
    pool.end();
  }
};

initDb();
