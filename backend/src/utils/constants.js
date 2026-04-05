const ROLES = {
  ADMIN: 'admin',
  ANALYST: 'analyst',
  VIEWER: 'viewer',
};

const RECORD_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
};

const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
};

const CATEGORIES = [
  'salary', 'freelance', 'investment', 'rental',
  'food', 'transport', 'utilities', 'rent',
  'healthcare', 'entertainment', 'shopping', 'education', 'other'
];

module.exports = { ROLES, RECORD_TYPES, USER_STATUS, CATEGORIES };
