const express = require('express');
const router = express.Router();
const controller = require('./record.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { checkRole } = require('../../middleware/role.middleware');
const { validate } = require('../../middleware/error.middleware');
const { createRecordValidation, updateRecordValidation } = require('./record.validation');

router.use(authenticate);

// All roles can view records
router.get('/', controller.getAll);
router.get('/:id', controller.getById);

// Admin and Analyst can create/update/delete
router.post('/', checkRole(['admin', 'analyst']), createRecordValidation, validate, controller.create);
router.put('/:id', checkRole(['admin', 'analyst']), updateRecordValidation, validate, controller.update);
router.delete('/:id', checkRole(['admin', 'analyst']), controller.remove);

module.exports = router;
