const recordService = require('./record.service');
const { success, created } = require('../../utils/apiResponse');

const getAll = async (req, res, next) => {
  try {
    const result = await recordService.getAll(req.query);
    return success(res, result);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const record = await recordService.getById(req.params.id);
    return success(res, record);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const record = await recordService.create(req.body, req.user);
    return created(res, record, 'Record created successfully');
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const record = await recordService.update(req.params.id, req.body, req.user);
    return success(res, record, 'Record updated successfully');
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await recordService.remove(req.params.id, req.user);
    return success(res, null, 'Record deleted successfully');
  } catch (err) { next(err); }
};

module.exports = { getAll, getById, create, update, remove };
