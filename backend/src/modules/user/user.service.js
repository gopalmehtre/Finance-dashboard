const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userRepo = require('./user.repository');

const login = async ({ email, password }) => {
  const user = await userRepo.findByEmail(email);
  if (!user) throw { statusCode: 401, message: 'Invalid email or password' };

  if (user.status === 'inactive') {
    throw { statusCode: 403, message: 'Account is deactivated. Contact an admin.' };
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) throw { statusCode: 401, message: 'Invalid email or password' };

  const token = jwt.sign(
    { id: user.id, name: user.name, email: user.email, role: user.role, status: user.status },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

const getAll = async (filters) => {
  return await userRepo.findAll(filters);
};

const getById = async (id) => {
  const user = await userRepo.findById(id);
  if (!user) throw { statusCode: 404, message: 'User not found' };
  return user;
};

const create = async ({ name, email, password, role = 'viewer', status = 'active' }) => {
  const existing = await userRepo.findByEmail(email);
  if (existing) throw { statusCode: 400, message: 'Email already in use' };

  const hashedPassword = await bcrypt.hash(password, 10);
  return await userRepo.create({ name, email, password: hashedPassword, role, status });
};

const update = async (id, payload, requestingUser) => {
  const user = await userRepo.findById(id);
  if (!user) throw { statusCode: 404, message: 'User not found' };

  // Non-admins can only update themselves, and cannot change role/status
  if (requestingUser.role !== 'admin') {
    if (requestingUser.id !== parseInt(id)) {
      throw { statusCode: 403, message: 'Cannot update another user' };
    }
    delete payload.role;
    delete payload.status;
  }

  if (payload.password) {
    payload.password = await bcrypt.hash(payload.password, 10);
  }

  if (payload.email && payload.email !== user.email) {
    const existing = await userRepo.findByEmail(payload.email);
    if (existing) throw { statusCode: 400, message: 'Email already in use' };
  }

  const updated = await userRepo.update(id, payload);
  return updated;
};

const remove = async (id, requestingUser) => {
  if (parseInt(id) === requestingUser.id) {
    throw { statusCode: 400, message: 'Cannot delete your own account' };
  }

  const user = await userRepo.findById(id);
  if (!user) throw { statusCode: 404, message: 'User not found' };

  return await userRepo.remove(id);
};

module.exports = { login, getAll, getById, create, update, remove };
