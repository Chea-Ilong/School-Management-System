import { createCrudModel } from '../../shared/crud/_base.model.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

const base = createCrudModel('discussion_messages');

export const discussionMessageModel = {
  ...base,
  async getByThreadId(threadId) {
    const { data, error } = await supabaseAdmin
      .from('discussion_messages')
      .select('*')
      .eq('thread_id', threadId)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  },

  async getByThreadIds(threadIds) {
    if (!threadIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('discussion_messages')
      .select('*')
      .in('thread_id', threadIds)
      .order('created_at', { ascending: true });

    if (error) throw error;
    return data;
  }
};
