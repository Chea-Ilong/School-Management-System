import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('quiz_attempts', 'submitted_at');

export const quizAttemptModel = {
  ...base,
  async getByQuizIds(quizIds) {
    if (!quizIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('quiz_attempts')
      .select('*')
      .in('quiz_id', quizIds)
      .order('submitted_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByStudentId(studentId) {
    const { data, error } = await supabaseAdmin
      .from('quiz_attempts')
      .select('*')
      .eq('student_id', studentId)
      .order('submitted_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getAllByQuizAndStudent(quizId, studentId) {
    const { data, error } = await supabaseAdmin
      .from('quiz_attempts')
      .select('*')
      .eq('quiz_id', quizId)
      .eq('student_id', studentId)
      .order('attempt_number', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByQuizAndStudent(quizId, studentId) {
    const rows = await this.getAllByQuizAndStudent(quizId, studentId);
    return rows[0] || null;
  }
};
