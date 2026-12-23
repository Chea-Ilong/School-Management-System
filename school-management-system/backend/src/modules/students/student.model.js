import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('students');

export const studentModel = {
  ...base,
  async getByUserId(userId) {
    const rows = await base.getAll({ user_id: userId });
    return rows?.[0] || null;
  },

  async getByClassIds(classIds) {
    if (!classIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('students')
      .select('*, enrollments!inner(class_id)')
      .in('enrollments.class_id', classIds)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const seen = new Set();
    return (data || [])
      .filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
      })
      .map(({ enrollments, ...row }) => row);
  }
};
