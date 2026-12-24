import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('announcements');

export const announcementModel = {
  ...base,
  async getVisible(roles, classIds = []) {
    let query = supabaseAdmin
      .from('announcements')
      .select('*')
      .or(`target_role.is.null,target_role.in.(${[].concat(roles).join(',')})`)
      .order('created_at', { ascending: false });

    if (classIds.length) {
      query = query.or(`class_id.is.null,class_id.in.(${classIds.join(',')})`);
    } else {
      query = query.is('class_id', null);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  }
};
