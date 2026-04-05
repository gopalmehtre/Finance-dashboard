const db = require('../../config/db');

const findAll = async ({ page = 1, limit = 20, role, status, search }) => {
  const offset = (page - 1) * limit;
  const conditions = [];
  const values = [];
  let idx = 1;

  if (role) { conditions.push(`role = $${idx++}`); values.push(role); }
  if (status) { conditions.push(`status = $${idx++}`); values.push(status); }
  if (search) { conditions.push(`(name ILIKE $${idx} OR email ILIKE $${idx})`); values.push(`%${search}%`); idx++; }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countResult = await db.query(
    `SELECT COUNT(*) FROM users ${where}`,
    values
  );

  const result = await db.query(
    `SELECT id, name, email, role, status, created_at FROM users ${where}
     ORDER BY created_at DESC LIMIT $${idx} OFFSET $${idx + 1}`,
    [...values, limit, offset]
  );

  return {
    users: result.rows,
    total: parseInt(countResult.rows[0].count),
    page,
    limit,
  };
};

const findById = async (id) => {
  const result = await db.query(
    `SELECT id, name, email, role, status, created_at, updated_at FROM users WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
};

const findByEmail = async (email) => {
  const result = await db.query(
    `SELECT * FROM users WHERE email = $1`,
    [email]
  );
  return result.rows[0] || null;
};

const create = async ({ name, email, password, role, status }) => {
  const result = await db.query(
    `INSERT INTO users (name, email, password, role, status)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, role, status, created_at`,
    [name, email, password, role, status]
  );
  return result.rows[0];
};

const update = async (id, fields) => {
  const allowed = ['name', 'email', 'role', 'status', 'password'];
  const setClauses = [];
  const values = [];
  let idx = 1;

  for (const key of allowed) {
    if (fields[key] !== undefined) {
      setClauses.push(`${key} = $${idx++}`);
      values.push(fields[key]);
    }
  }

  if (!setClauses.length) return null;

  setClauses.push(`updated_at = NOW()`);
  values.push(id);

  const result = await db.query(
    `UPDATE users SET ${setClauses.join(', ')}
     WHERE id = $${idx}
     RETURNING id, name, email, role, status, updated_at`,
    values
  );
  return result.rows[0] || null;
};

const remove = async (id) => {
  const result = await db.query(
    `DELETE FROM users WHERE id = $1 RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
};

module.exports = { findAll, findById, findByEmail, create, update, remove };
