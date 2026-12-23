import { createCrudModel } from '../../shared/crud/_base.model.js';

const base = createCrudModel('teachers');

export const teacherModel = {
  ...base,
  async getByUserId(userId) {
    const rows = await base.getAll({ user_id: userId });
    return rows?.[0] || null;
  }
};
