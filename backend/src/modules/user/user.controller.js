const userService = require('./user.service');
const { success, created, error } = require('../../utils/apiResponse');

const login = async (req, res, next) => {
  try {
    const result = await userService.login(req.body);
    return success(res, result, 'Login successful');
  } catch (err) { next(err); }
};

const getAll = async (req, res, next) => {
  try {
    const result = await userService.getAll(req.query);
    return success(res, result);
  } catch (err) { next(err); }
};

const getById = async (req, res, next) => {
  try {
    const user = await userService.getById(req.params.id);
    return success(res, user);
  } catch (err) { next(err); }
};

const getMe = async (req, res, next) => {
  try {
    const user = await userService.getById(req.user.id);
    return success(res, user);
  } catch (err) { next(err); }
};

const create = async (req, res, next) => {
  try {
    const user = await userService.create(req.body);
    return created(res, user, 'User created successfully');
  } catch (err) { next(err); }
};

const update = async (req, res, next) => {
  try {
    const user = await userService.update(req.params.id, req.body, req.user);
    return success(res, user, 'User updated successfully');
  } catch (err) { next(err); }
};

const remove = async (req, res, next) => {
  try {
    await userService.remove(req.params.id, req.user);
    return success(res, null, 'User deleted successfully');
  } catch (err) { next(err); }
};

module.exports = { login, getAll, getById, getMe, create, update, remove };
