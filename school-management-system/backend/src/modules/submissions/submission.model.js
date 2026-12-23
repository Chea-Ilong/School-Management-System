import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('submissions');

export const submissionModel = {
  ...base,
  async getByAssignmentIds(assignmentIds) {
    if (!assignmentIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('submissions')
      .select('*')
      .in('assignment_id', assignmentIds)
      .order('submitted_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByStudentId(studentId) {
    const { data, error } = await supabaseAdmin
      .from('submissions')
      .select('*')
      .eq('student_id', studentId)
      .order('submitted_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByAssignmentAndStudent(assignmentId, studentId) {
    const { data, error } = await supabaseAdmin
      .from('submissions')
      .select('*')
      .eq('assignment_id', assignmentId)
      .eq('student_id', studentId)
      .maybeSingle();

    if (error) throw error;
    return data;
  }
};
