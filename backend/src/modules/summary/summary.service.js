const db = require('../../config/db');

const getOverview = async ({ startDate, endDate } = {}) => {
  const conditions = ['is_deleted = FALSE'];
  const values = [];
  let idx = 1;

  if (startDate) { conditions.push(`date >= $${idx++}`); values.push(startDate); }
  if (endDate) { conditions.push(`date <= $${idx++}`); values.push(endDate); }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const result = await db.query(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expense,
       COUNT(*) AS total_records,
       COUNT(CASE WHEN type = 'income' THEN 1 END) AS income_count,
       COUNT(CASE WHEN type = 'expense' THEN 1 END) AS expense_count
     FROM records ${where}`,
    values
  );

  const row = result.rows[0];
  const totalIncome = parseFloat(row.total_income);
  const totalExpense = parseFloat(row.total_expense);

  return {
    totalIncome,
    totalExpense,
    netBalance: totalIncome - totalExpense,
    totalRecords: parseInt(row.total_records),
    incomeCount: parseInt(row.income_count),
    expenseCount: parseInt(row.expense_count),
  };
};

const getCategoryWise = async ({ type, startDate, endDate } = {}) => {
  const conditions = ['is_deleted = FALSE'];
  const values = [];
  let idx = 1;

  if (type) { conditions.push(`type = $${idx++}`); values.push(type); }
  if (startDate) { conditions.push(`date >= $${idx++}`); values.push(startDate); }
  if (endDate) { conditions.push(`date <= $${idx++}`); values.push(endDate); }

  const where = `WHERE ${conditions.join(' AND ')}`;

  const result = await db.query(
    `SELECT
       category,
       type,
       COALESCE(SUM(amount), 0) AS total,
       COUNT(*) AS count
     FROM records ${where}
     GROUP BY category, type
     ORDER BY total DESC`,
    values
  );

  return result.rows.map(r => ({
    category: r.category,
    type: r.type,
    total: parseFloat(r.total),
    count: parseInt(r.count),
  }));
};

const getMonthlyTrend = async ({ year } = {}) => {
  const currentYear = year || new Date().getFullYear();

  const result = await db.query(
    `SELECT
       TO_CHAR(date, 'YYYY-MM') AS month,
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
     FROM records
     WHERE is_deleted = FALSE
       AND EXTRACT(YEAR FROM date) = $1
     GROUP BY TO_CHAR(date, 'YYYY-MM')
     ORDER BY month ASC`,
    [currentYear]
  );

  return result.rows.map(r => ({
    month: r.month,
    income: parseFloat(r.income),
    expense: parseFloat(r.expense),
    net: parseFloat(r.income) - parseFloat(r.expense),
  }));
};

const getWeeklyTrend = async () => {
  const result = await db.query(
    `SELECT
       TO_CHAR(date, 'IYYY-IW') AS week,
       MIN(date)::TEXT AS week_start,
       COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
       COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS expense
     FROM records
     WHERE is_deleted = FALSE
       AND date >= NOW() - INTERVAL '12 weeks'
     GROUP BY TO_CHAR(date, 'IYYY-IW')
     ORDER BY week ASC`
  );

  return result.rows.map(r => ({
    week: r.week,
    weekStart: r.week_start,
    income: parseFloat(r.income),
    expense: parseFloat(r.expense),
    net: parseFloat(r.income) - parseFloat(r.expense),
  }));
};

const getRecentActivity = async (limit = 10) => {
  const result = await db.query(
    `SELECT r.id, r.amount, r.type, r.category, r.date, r.note, u.name AS creator_name
     FROM records r
     LEFT JOIN users u ON r.created_by = u.id
     WHERE r.is_deleted = FALSE
     ORDER BY r.created_at DESC
     LIMIT $1`,
    [limit]
  );

  return result.rows.map(r => ({
    ...r,
    amount: parseFloat(r.amount),
  }));
};

const getTopCategories = async ({ type = 'expense', limit = 5 } = {}) => {
  const result = await db.query(
    `SELECT category, COALESCE(SUM(amount), 0) AS total, COUNT(*) AS count
     FROM records
     WHERE is_deleted = FALSE AND type = $1
     GROUP BY category
     ORDER BY total DESC
     LIMIT $2`,
    [type, limit]
  );

  return result.rows.map(r => ({
    category: r.category,
    total: parseFloat(r.total),
    count: parseInt(r.count),
  }));
};

module.exports = {
  getOverview,
  getCategoryWise,
  getMonthlyTrend,
  getWeeklyTrend,
  getRecentActivity,
  getTopCategories,
};
