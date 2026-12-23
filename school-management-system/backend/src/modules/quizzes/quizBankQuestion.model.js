import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('quiz_bank_questions');

export const quizBankQuestionModel = {
  ...base,
  async getByTeacherId(teacherId) {
    return base.getAll({ teacher_id: teacherId });
  },

  async getByIds(ids) {
    if (!ids.length) return [];

    const { data, error } = await supabaseAdmin
      .from('quiz_bank_questions')
      .select('*')
      .in('id', ids)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
