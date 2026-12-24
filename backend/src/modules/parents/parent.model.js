import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('parents');

export const parentModel = {
  ...base,
  async getByUserId(userId) {
    const rows = await base.getAll({ user_id: userId });
    return rows?.[0] || null;
  },

  // The parent's own user id plus those of their linked children. Failed lookups narrow
  // the result rather than throwing, so a caller never sees more than their own rows.
  async getHouseholdUserIds(userId) {
    const { data: parent } = await supabaseAdmin.from('parents').select('id').eq('user_id', userId).single();
    if (!parent) return [userId];

    const { data: links } = await supabaseAdmin.from('student_parents').select('student_id').eq('parent_id', parent.id);
    if (!links?.length) return [userId];

    const studentIds = links.map((link) => link.student_id);
    const { data: students } = await supabaseAdmin.from('students').select('user_id').in('id', studentIds);
    return [userId, ...(students || []).map((student) => student.user_id)];
  }
};
