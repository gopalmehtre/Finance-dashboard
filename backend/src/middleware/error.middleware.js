const { validationResult } = require('express-validator');
const { error, badRequest } = require('../utils/apiResponse');

/**
 * Express-validator middleware: run after validators
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return badRequest(res, 'Validation failed', errors.array().map(e => ({
      field: e.path,
      message: e.msg,
    })));
  }
  next();
};

/**
 * Global error handler (last middleware in app.js)
 */
const globalErrorHandler = (err, req, res, next) => {
  console.error('Unhandled error:', err);

  // PostgreSQL unique violation
  if (err.code === '23505') {
    return badRequest(res, 'Duplicate entry: ' + (err.detail || 'Value already exists'));
  }

  // PostgreSQL foreign key violation
  if (err.code === '23503') {
    return badRequest(res, 'Referenced resource does not exist');
  }

  return error(res, err.message || 'Internal server error', err.statusCode || 500);
};

module.exports = { validate, globalErrorHandler };
