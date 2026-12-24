import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('grades');

export const gradeModel = {
  ...base,
  async getByAssignmentIds(assignmentIds) {
    if (!assignmentIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('grades')
      .select('*')
      .in('assignment_id', assignmentIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByStudentId(studentId) {
    const { data, error } = await supabaseAdmin
      .from('grades')
      .select('*, assignments(title)')
      .eq('student_id', studentId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }
};
