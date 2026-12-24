import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('report_cards');

export const reportCardModel = {
  ...base,
  async getByStudentId(studentId, status = null) {
    let query = supabaseAdmin.from('report_cards').select('*').eq('student_id', studentId).order('created_at', { ascending: false });
    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async getByClassIds(classIds) {
    if (!classIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('report_cards')
      .select('*')
      .in('class_id', classIds)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  async getByNaturalKey(studentId, classId, termLabel, academicYear) {
    const { data, error } = await supabaseAdmin
      .from('report_cards')
      .select('*')
      .eq('student_id', studentId)
      .eq('class_id', classId)
      .eq('term_label', termLabel)
      .eq('academic_year', academicYear)
      .maybeSingle();

    if (error) throw error;
    return data;
  }
};
