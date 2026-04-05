require('dotenv').config();
const pool = require('./config/db');
const bcrypt = require('bcryptjs');

const seedRecords = async () => {
  const client = await pool.connect();

  try {
    // Get admin user id
    const adminResult = await client.query(
      `SELECT id FROM users WHERE email = 'admin@finance.com'`
    );

    if (adminResult.rows.length === 0) {
      console.log('Admin user not found. Run npm run db:init first.');
      return;
    }

    const adminId = adminResult.rows[0].id;

    const year = new Date().getFullYear();

    const records = [
      { amount: 80000, type: 'income',  category: 'salary',    date: `${year}-01-05`, note: 'January salary' },
      { amount: 80000, type: 'income',  category: 'salary',    date: `${year}-02-05`, note: 'February salary' },
      { amount: 80000, type: 'income',  category: 'salary',    date: `${year}-03-05`, note: 'March salary' },
      { amount: 15000, type: 'expense', category: 'rent',      date: `${year}-01-10`, note: 'House rent' },
      { amount: 3500,  type: 'expense', category: 'food',      date: `${year}-01-15`, note: 'Groceries' },
      { amount: 5000,  type: 'expense', category: 'transport', date: `${year}-02-20`, note: 'Car service' },
    ];

    for (const r of records) {
      await client.query(
        `INSERT INTO records (amount, type, category, date, note, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [r.amount, r.type, r.category, r.date, r.note, adminId]
      );
      console.log(`  Added: ${r.type} | ${r.category} | ${r.amount} | ${r.note}`);
    }

    console.log(`\nSuccessfully seeded ${records.length} records.`);
  } catch (err) {
    console.error('Seed failed:', err.message);
  } finally {
    client.release();
    pool.end();
  }
};

seedRecords();
