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
  },

  // Overwrites the day's record if one exists, otherwise adds it.
  async markExcused({ studentId, classId, date }) {
    const { data: existing } = await supabaseAdmin
      .from('attendance')
      .select('id')
      .eq('student_id', studentId)
      .eq('class_id', classId)
      .eq('date', date)
      .maybeSingle();

    const excused = { status: 'excused', marked_by: null };
    const { error } = existing?.id
      ? await supabaseAdmin.from('attendance').update(excused).eq('id', existing.id)
      : await supabaseAdmin
          .from('attendance')
          .insert({ student_id: studentId, class_id: classId, date, ...excused });
    if (error) throw error;
  }
};
