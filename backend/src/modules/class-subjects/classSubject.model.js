import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('class_subjects');

export const classSubjectModel = {
  ...base,
  async getByTeacherId(teacherId) {
    return base.getAll({ teacher_id: teacherId });
  },

  async getByClassIds(classIds) {
    if (!classIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('class_subjects')
      .select('*')
      .in('class_id', classIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
