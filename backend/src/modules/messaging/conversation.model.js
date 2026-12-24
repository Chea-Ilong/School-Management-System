import { supabaseAdmin } from '../../shared/config/supabaseClient.js';

export const conversationModel = {
  async getIdsByUserId(userId) {
    const { data, error } = await supabaseAdmin
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', userId);
    if (error) throw error;
    return (data || []).map((item) => item.conversation_id);
  },

  async getParticipants(conversationIds) {
    if (!conversationIds.length) return [];

    const { data, error } = await supabaseAdmin
      .from('conversation_participants')
      .select('conversation_id, user_id')
      .in('conversation_id', conversationIds);
    if (error) throw error;
    return data || [];
  },

  // Of the given conversations, the ones this user also takes part in.
  async filterIdsByParticipant(conversationIds, userId) {
    const { data, error } = await supabaseAdmin
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', userId)
      .in('conversation_id', conversationIds);
    if (error) throw error;
    return (data || []).map((item) => item.conversation_id);
  },

  async findDirectId(conversationIds) {
    const { data, error } = await supabaseAdmin
      .from('conversations')
      .select('id')
      .eq('type', 'direct')
      .in('id', conversationIds)
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data?.id || null;
  },

  async createDirect(userIds) {
    const { data: conversation, error } = await supabaseAdmin
      .from('conversations')
      .insert({ type: 'direct' })
      .select('id')
      .single();
    if (error) throw error;

    const { error: participantError } = await supabaseAdmin
      .from('conversation_participants')
      .insert(userIds.map((userId) => ({ conversation_id: conversation.id, user_id: userId })));
    if (participantError) throw participantError;

    return conversation.id;
  }
};
