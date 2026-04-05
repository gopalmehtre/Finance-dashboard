const summaryService = require('./summary.service');
const { success } = require('../../utils/apiResponse');

const getOverview = async (req, res, next) => {
  try {
    const data = await summaryService.getOverview(req.query);
    return success(res, data);
  } catch (err) { next(err); }
};

const getCategoryWise = async (req, res, next) => {
  try {
    const data = await summaryService.getCategoryWise(req.query);
    return success(res, data);
  } catch (err) { next(err); }
};

const getMonthlyTrend = async (req, res, next) => {
  try {
    const data = await summaryService.getMonthlyTrend(req.query);
    return success(res, data);
  } catch (err) { next(err); }
};

const getWeeklyTrend = async (req, res, next) => {
  try {
    const data = await summaryService.getWeeklyTrend();
    return success(res, data);
  } catch (err) { next(err); }
};

const getRecentActivity = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const data = await summaryService.getRecentActivity(limit);
    return success(res, data);
  } catch (err) { next(err); }
};

const getTopCategories = async (req, res, next) => {
  try {
    const data = await summaryService.getTopCategories(req.query);
    return success(res, data);
  } catch (err) { next(err); }
};

module.exports = {
  getOverview,
  getCategoryWise,
  getMonthlyTrend,
  getWeeklyTrend,
  getRecentActivity,
  getTopCategories,
};
