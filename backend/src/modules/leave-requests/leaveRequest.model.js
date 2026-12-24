import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

export const leaveRequestModel = {
  ...createCrudModel('leave_requests'),

  async getByStudentIds(studentIds, status) {
    let query = supabaseAdmin.from('leave_requests').select('*').in('student_id', studentIds);
    if (status) query = query.eq('status', status);

    const { data, error } = await query.order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }
};
