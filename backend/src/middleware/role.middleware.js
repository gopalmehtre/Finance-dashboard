const { forbidden } = require('../utils/apiResponse');

/**
 * Check if authenticated user has one of the allowed roles
 * Usage: checkRole(['admin', 'analyst'])
 */
const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return forbidden(res, 'Not authenticated');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return forbidden(res, `Access denied. Required roles: ${allowedRoles.join(', ')}`);
    }

    next();
  };
};

/**
 * Check if user is active (not deactivated)
 */
const checkActive = (req, res, next) => {
  if (req.user && req.user.status === 'inactive') {
    return forbidden(res, 'Your account has been deactivated');
  }
  next();
};

module.exports = { checkRole, checkActive };
