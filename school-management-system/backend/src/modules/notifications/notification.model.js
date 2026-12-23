import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

export const notificationModel = {
  ...createCrudModel('notifications'),

  // recipientId is the enforced owner (null for admins); userId is the client's own
  // filter. Both apply, so a client filter can never widen the enforced one.
  async getPage({ recipientId = null, userId = null, isRead = null }, pagination) {
    const { limit, offset, cursor, sortBy, sortOrder } = pagination;
    let query = supabaseAdmin.from('notifications').select('*', { count: 'exact' });

    if (recipientId) query = query.eq('user_id', recipientId);
    if (userId) query = query.eq('user_id', userId);
    if (isRead !== null) query = query.eq('is_read', isRead);
    if (cursor) query = query.lt('created_at', cursor);

    const { data, count, error } = await query
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return { data, count };
  },

  async markAllRead(userId) {
    const { error } = await supabaseAdmin
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('is_read', false);
    if (error) throw error;
  }
};
