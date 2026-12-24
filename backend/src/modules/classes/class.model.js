import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('classes');

export const classModel = {
  ...base,
  async getByIds(ids) {
    if (!ids.length) return [];

    const { data, error } = await supabaseAdmin
      .from('classes')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
