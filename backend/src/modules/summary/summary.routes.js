const express = require('express');
const router = express.Router();
const controller = require('./summary.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { checkRole } = require('../../middleware/role.middleware');

router.use(authenticate);

// All authenticated users can access summaries
router.get('/overview', controller.getOverview);
router.get('/category-wise', controller.getCategoryWise);
router.get('/monthly-trend', controller.getMonthlyTrend);
router.get('/weekly-trend', controller.getWeeklyTrend);
router.get('/recent-activity', controller.getRecentActivity);
router.get('/top-categories', controller.getTopCategories);

module.exports = router;
