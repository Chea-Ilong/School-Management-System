import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('enrollments', 'enrolled_at');

export const enrollmentModel = {
  ...base,
  async getByStudentId(studentId) {
    return base.getAll({ student_id: studentId });
  },

  async getByClassIds(classIds) {
    if (!classIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('enrollments')
      .select('*')
      .in('class_id', classIds)
      .order('enrolled_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async isStudentEnrolledInClass(studentId, classId) {
    const { data, error } = await supabaseAdmin
      .from('enrollments')
      .select('id')
      .eq('student_id', studentId)
      .eq('class_id', classId)
      .maybeSingle();

    if (error) throw error;
    return Boolean(data?.id);
  },

  async getLatestClassId(studentId) {
    const { data, error } = await supabaseAdmin
      .from('enrollments')
      .select('class_id')
      .eq('student_id', studentId)
      .order('enrolled_at', { ascending: false })
      .limit(1);

    if (error) throw error;
    return data?.[0]?.class_id ?? null;
  }
};
