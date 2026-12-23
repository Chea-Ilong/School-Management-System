import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('quizzes');

export const quizModel = {
  ...base,
  async getByClassSubjectIds(classSubjectIds) {
    if (!classSubjectIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('quizzes')
      .select('*')
      .in('class_subject_id', classSubjectIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByIds(ids) {
    if (!ids.length) return [];

    const { data, error } = await supabaseAdmin
      .from('quizzes')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
