import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { assertQuerySucceeded } from '../../shared/utils/httpError.js';

export const auditLogModel = {
  async getPage(filters, { limit, offset }) {
    const { actor_user_id, actor_role, action, resource, success, start_date, end_date } = filters;
    let query = supabaseAdmin.from('audit_logs').select('*', { count: 'exact' });

    if (actor_user_id) query = query.eq('actor_user_id', actor_user_id);
    if (actor_role) query = query.eq('actor_role', actor_role);
    if (action) query = query.eq('action', action.toUpperCase());
    if (resource) query = query.eq('resource', resource);
    if (success === 'true' || success === 'false') query = query.eq('success', success === 'true');
    if (start_date) query = query.gte('created_at', start_date);
    if (end_date) query = query.lte('created_at', end_date);

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);
    assertQuerySucceeded(error);
    return { rows: data || [], total: count || 0 };
  },

  async create(entry) {
    const { error } = await supabaseAdmin.from('audit_logs').insert(entry);
    if (error) throw error;
  }
};
