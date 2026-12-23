import { conversationModel } from './conversation.model.js';

export const messagingService = {
  toThreadMessages({ rows, participants, users }) {
    const usersById = Object.fromEntries((users || []).map((user) => [user.id, user]));
    const participantsByConversation = (participants || []).reduce((acc, row) => {
      acc[row.conversation_id] = acc[row.conversation_id] || [];
      acc[row.conversation_id].push(row.user_id);
      return acc;
    }, {});

    return (rows || []).map((item) => {
      const threadParticipants = participantsByConversation[item.conversation_id] || [];
      const receiverId = threadParticipants.find((userId) => userId !== item.sender_id) || null;
      return {
        id: item.id,
        conversation_id: item.conversation_id,
        sender_id: item.sender_id,
        receiver_id: receiverId,
        message_body: item.body,
        is_read: Boolean(item.read_at),
        created_at: item.created_at,
        sender: usersById[item.sender_id] || null,
        receiver: usersById[receiverId] || null
      };
    });
  },

  async findOrCreateConversation(senderId, receiverId) {
    const senderConversationIds = await conversationModel.getIdsByUserId(senderId);

    if (senderConversationIds.length) {
      const sharedIds = await conversationModel.filterIdsByParticipant(senderConversationIds, receiverId);
      const existingId = sharedIds.length ? await conversationModel.findDirectId(sharedIds) : null;
      if (existingId) return existingId;
    }

    return conversationModel.createDirect([senderId, receiverId]);
  }
};
