import { createCrudModel } from './_base.model.js';
import { supabaseAdmin } from '../config/supabaseClient.js';

const base = createCrudModel('parents');

export const parentModel = {
  ...base,
  async getByUserId(userId) {
    const rows = await base.getAll({ user_id: userId });
    return rows?.[0] || null;
  }
};
