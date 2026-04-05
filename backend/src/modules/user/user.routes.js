const express = require('express');
const router = express.Router();
const controller = require('./user.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { checkRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/error.middleware');
const { loginValidation, createUserValidation, updateUserValidation } = require('./user.validation');
const { authLimiter } = require('../../middleware/rateLimiter.middleware');

// Public routes
router.post('/login', authLimiter, loginValidation, validate, controller.login);

// Protected routes
router.use(authenticate);

router.get('/me', controller.getMe);

// Admin only
router.get('/', checkRole(['admin']), controller.getAll);
router.post('/', checkRole(['admin']), createUserValidation, validate, controller.create);
router.get('/:id', checkRole(['admin']), controller.getById);
router.put('/:id', updateUserValidation, validate, controller.update); // checked in service
router.delete('/:id', checkRole(['admin']), controller.remove);

module.exports = router;
