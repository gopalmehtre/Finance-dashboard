const db = require('../../config/db');

const findAll = async ({ page = 1, limit = 20, type, category, startDate, endDate, search, createdBy }) => {
  const offset = (page - 1) * limit;
  const conditions = ['r.is_deleted = FALSE'];
  const values = [];
  let idx = 1;

  if (type) { conditions.push(`r.type = $${idx++}`); values.push(type); }
  if (category) { conditions.push(`r.category = $${idx++}`); values.push(category); }
  if (startDate) { conditions.push(`r.date >= $${idx++}`); values.push(startDate); }
  if (endDate) { conditions.push(`r.date <= $${idx++}`); values.push(endDate); }
  if (createdBy) { conditions.push(`r.created_by = $${idx++}`); values.push(createdBy); }
  if (search) {
    conditions.push(`(r.note ILIKE $${idx} OR r.category ILIKE $${idx})`);
    values.push(`%${search}%`);
    idx++;
  }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const countResult = await db.query(
    `SELECT COUNT(*) FROM records r ${where}`,
    values
  );

  const result = await db.query(
    `SELECT r.*, u.name as creator_name
     FROM records r
     LEFT JOIN users u ON r.created_by = u.id
     ${where}
     ORDER BY r.date DESC, r.created_at DESC
     LIMIT $${idx} OFFSET $${idx + 1}`,
    [...values, limit, offset]
  );

  return {
    records: result.rows,
    total: parseInt(countResult.rows[0].count),
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(parseInt(countResult.rows[0].count) / limit),
  };
};

const findById = async (id) => {
  const result = await db.query(
    `SELECT r.*, u.name as creator_name
     FROM records r
     LEFT JOIN users u ON r.created_by = u.id
     WHERE r.id = $1 AND r.is_deleted = FALSE`,
    [id]
  );
  return result.rows[0] || null;
};

const create = async ({ amount, type, category, date, note, createdBy }) => {
  const result = await db.query(
    `INSERT INTO records (amount, type, category, date, note, created_by)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [amount, type, category, date, note || null, createdBy]
  );
  return result.rows[0];
};

const update = async (id, fields) => {
  const allowed = ['amount', 'type', 'category', 'date', 'note'];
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
    `UPDATE records SET ${setClauses.join(', ')}
     WHERE id = $${idx} AND is_deleted = FALSE
     RETURNING *`,
    values
  );
  return result.rows[0] || null;
};

// Soft delete
const softDelete = async (id) => {
  const result = await db.query(
    `UPDATE records SET is_deleted = TRUE, updated_at = NOW()
     WHERE id = $1 AND is_deleted = FALSE
     RETURNING id`,
    [id]
  );
  return result.rows[0] || null;
};

module.exports = { findAll, findById, create, update, softDelete };
