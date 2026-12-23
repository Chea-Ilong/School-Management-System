import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('attendance');

export const attendanceModel = {
  ...base,
  async getByClassIds(classIds) {
    if (!classIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('attendance')
      .select('*')
      .in('class_id', classIds)
      .order('date', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByStudentId(studentId) {
    const { data, error } = await supabaseAdmin
      .from('attendance')
      .select('*')
      .eq('student_id', studentId)
      .order('date', { ascending: false });

    if (error) throw error;
    return data;
  }
};
