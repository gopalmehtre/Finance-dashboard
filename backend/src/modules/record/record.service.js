const recordRepo = require('./record.repository');

const getAll = async (filters) => {
  return await recordRepo.findAll(filters);
};

const getById = async (id) => {
  const record = await recordRepo.findById(id);
  if (!record) throw { statusCode: 404, message: 'Record not found' };
  return record;
};

const create = async (payload, user) => {
  const { amount, type, category, date, note } = payload;

  if (!amount || amount <= 0) {
    throw { statusCode: 400, message: 'Amount must be a positive number' };
  }

  return await recordRepo.create({
    amount,
    type,
    category,
    date,
    note,
    createdBy: user.id,
  });
};

const update = async (id, payload, user) => {
  const record = await recordRepo.findById(id);
  if (!record) throw { statusCode: 404, message: 'Record not found' };

  // Analysts can only update their own records
  if (user.role === 'analyst' && record.created_by !== user.id) {
    throw { statusCode: 403, message: 'Cannot modify records created by others' };
  }

  if (payload.amount !== undefined && payload.amount <= 0) {
    throw { statusCode: 400, message: 'Amount must be a positive number' };
  }

  const updated = await recordRepo.update(id, payload);
  if (!updated) throw { statusCode: 400, message: 'Nothing to update' };
  return updated;
};

const remove = async (id, user) => {
  const record = await recordRepo.findById(id);
  if (!record) throw { statusCode: 404, message: 'Record not found' };

  // Only admins can delete any record; analysts can delete their own
  if (user.role === 'analyst' && record.created_by !== user.id) {
    throw { statusCode: 403, message: 'Cannot delete records created by others' };
  }

  const deleted = await recordRepo.softDelete(id);
  if (!deleted) throw { statusCode: 404, message: 'Record not found or already deleted' };
  return deleted;
};

module.exports = { getAll, getById, create, update, remove };
