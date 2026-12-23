import { success } from '../../shared/utils/apiResponse.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { getPagination } from '../../shared/utils/pagination.js';
import { HttpError } from '../../shared/utils/httpError.js';

export const auditLogController = {
  list: async (req, res, next) => {
    try {
      const { limit, offset } = getPagination(req);
      const { actor_user_id, actor_role, action, resource, success: successFilter, start_date, end_date } = req.query;

      let query = supabaseAdmin.from('audit_logs').select('*', { count: 'exact' });

      if (actor_user_id) {
        query = query.eq('actor_user_id', actor_user_id);
      }
      if (actor_role) {
        query = query.eq('actor_role', actor_role);
      }
      if (action) {
        query = query.eq('action', action.toUpperCase());
      }
      if (resource) {
        query = query.eq('resource', resource);
      }
      if (successFilter === 'true' || successFilter === 'false') {
        query = query.eq('success', successFilter === 'true');
      }
      if (start_date) {
        query = query.gte('created_at', start_date);
      }
      if (end_date) {
        query = query.lte('created_at', end_date);
      }

      const { data, count, error } = await query
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        throw new HttpError(400, error.message);
      }

      return success(
        res,
        {
          rows: data || [],
          meta: {
            page: Math.floor(offset / limit) + 1,
            limit,
            total: count || 0,
            totalPages: limit > 0 ? Math.max(1, Math.ceil((count || 0) / limit)) : 1
          }
        },
        'Audit logs fetched successfully'
      );
    } catch (error) {
      return next(error);
    }
  }
};
