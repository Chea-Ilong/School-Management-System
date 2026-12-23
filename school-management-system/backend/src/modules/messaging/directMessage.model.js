import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

export const directMessageModel = {
  ...createCrudModel('direct_messages'),

  async getPageByConversationIds(conversationIds, { limit, offset, cursor, sortBy, sortOrder }) {
    let query = supabaseAdmin
      .from('direct_messages')
      .select('*', { count: 'exact' })
      .in('conversation_id', conversationIds);

    if (cursor) query = query.lt('created_at', cursor);

    const { data, count, error } = await query
      .order(sortBy, { ascending: sortOrder === 'asc' })
      .range(offset, offset + limit - 1);
    if (error) throw error;
    return { data: data || [], count };
  }
};
