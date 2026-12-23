import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { directMessageModel } from './directMessage.model.js';
import { getPagination } from '../../shared/utils/pagination.js';
import { success } from '../../shared/utils/apiResponse.js';
import { supabaseAdmin } from '../../shared/config/supabaseClient.js';
import { notificationService } from '../notifications/notification.service.js';
import { accessService } from '../../shared/access/access.service.js';
import { createHttpError } from '../../shared/utils/httpError.js';

const baseController = createCrudController(directMessageModel, { resourceName: 'DirectMessage', withListFilters: true });

const getConversationIdsByUser = async (userId) => {
  const { data, error } = await supabaseAdmin
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data || []).map((item) => item.conversation_id);
};

const getParticipantsByConversationIds = async (conversationIds) => {
  if (!conversationIds.length) {
    return [];
  }

  const { data, error } = await supabaseAdmin
    .from('conversation_participants')
    .select('conversation_id, user_id')
    .in('conversation_id', conversationIds);

  if (error) throw error;
  return data || [];
};

const getUsersByIds = async (userIds) => {
  const distinctUserIds = [...new Set((userIds || []).filter(Boolean))];
  if (!distinctUserIds.length) {
    return [];
  }

  const { data, error } = await supabaseAdmin
    .from('users')
    .select('id, full_name, role')
    .in('id', distinctUserIds);
  if (error) throw error;
  return data || [];
};

const normalizeMessages = ({ rows, participants, users }) => {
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
};

const findOrCreateConversation = async (senderId, receiverId) => {
  const { data: senderConversations, error: senderError } = await supabaseAdmin
    .from('conversation_participants')
    .select('conversation_id')
    .eq('user_id', senderId);
  if (senderError) throw senderError;

  const senderConversationIds = (senderConversations || []).map((item) => item.conversation_id);

  if (senderConversationIds.length) {
    const { data: receiverInConversations, error: receiverError } = await supabaseAdmin
      .from('conversation_participants')
      .select('conversation_id')
      .eq('user_id', receiverId)
      .in('conversation_id', senderConversationIds);
    if (receiverError) throw receiverError;

    const sharedIds = (receiverInConversations || []).map((item) => item.conversation_id);

    if (sharedIds.length) {
      const { data: existingConversation, error: conversationError } = await supabaseAdmin
        .from('conversations')
        .select('id')
        .eq('type', 'direct')
        .in('id', sharedIds)
        .limit(1)
        .maybeSingle();

      if (conversationError) throw conversationError;
      if (existingConversation?.id) return existingConversation.id;
    }
  }

  const { data: createdConversation, error: createConversationError } = await supabaseAdmin
    .from('conversations')
    .insert({ type: 'direct' })
    .select('id')
    .single();
  if (createConversationError) throw createConversationError;

  const { error: participantError } = await supabaseAdmin.from('conversation_participants').insert([
    { conversation_id: createdConversation.id, user_id: senderId },
    { conversation_id: createdConversation.id, user_id: receiverId }
  ]);
  if (participantError) throw participantError;

  return createdConversation.id;
};

export const directMessageController = {
  ...baseController,
  contacts: async (req, res, next) => {
    try {
      const { data, error } = await supabaseAdmin
        .from('users')
        .select('id, full_name, role, email')
        .neq('id', req.appUser.id)
        .order('full_name', { ascending: true });

      if (error) {
        throw error;
      }

      let contacts = data || [];

      if (req.appUser.role !== 'admin' && !contacts.some((user) => user.role === 'admin')) {
        const { data: admins, error: adminError } = await supabaseAdmin
          .from('users')
          .select('id, full_name, role, email')
          .eq('role', 'admin')
          .neq('id', req.appUser.id);

        if (adminError) {
          throw adminError;
        }

        const merged = [...(admins || []), ...contacts];
        contacts = merged.filter((item, index) => merged.findIndex((candidate) => candidate.id === item.id) === index);
      }

      return success(res, contacts);
    } catch (error) {
      return next(error);
    }
  },
  list: async (req, res, next) => {
    try {
      const { limit, offset, cursor, sortBy, sortOrder } = getPagination(req, {
        defaultSortBy: 'created_at',
        allowedSortBy: ['created_at']
      });
      const conversationIds = await getConversationIdsByUser(req.appUser.id);
      if (!conversationIds.length) {
        return success(res, { data: [], count: 0, page: 1, limit, nextCursor: null });
      }

      let query = supabaseAdmin
        .from('direct_messages')
        .select('*', { count: 'exact' })
        .in('conversation_id', conversationIds);

      if (cursor) {
        query = query.lt('created_at', cursor);
      }

      query = query.order(sortBy, { ascending: sortOrder === 'asc' }).range(offset, offset + limit - 1);

      const { data, count, error } = await query;
      if (error) throw error;

      const allParticipants = await getParticipantsByConversationIds(conversationIds);
      const userIds = [...new Set(allParticipants.map((row) => row.user_id).concat((data || []).map((row) => row.sender_id)))];
      const users = await getUsersByIds(userIds);
      const normalized = normalizeMessages({ rows: data || [], participants: allParticipants, users });

      return success(res, {
        data: normalized,
        count,
        page: Math.floor(offset / limit) + 1,
        limit,
        nextCursor: normalized.length > 0 ? normalized[normalized.length - 1].created_at : null
      });
    } catch (error) {
      return next(error);
    }
  },
  thread: async (req, res, next) => {
    try {
      const currentUserId = req.appUser.id;
      const otherUserId = req.params.userId;
      const { limit, offset, cursor } = getPagination(req, {
        defaultSortBy: 'created_at',
        allowedSortBy: ['created_at']
      });

      const currentConversationIds = await getConversationIdsByUser(currentUserId);
      if (!currentConversationIds.length) {
        return success(res, { data: [], count: 0, page: 1, limit, nextCursor: null });
      }

      const sharedParticipants = await getParticipantsByConversationIds(currentConversationIds);
      const sharedConversationIds = [...new Set(
        sharedParticipants
          .filter((row) => row.user_id === otherUserId)
          .map((row) => row.conversation_id)
      )];

      if (!sharedConversationIds.length) {
        return success(res, { data: [], count: 0, page: 1, limit, nextCursor: null });
      }

      let query = supabaseAdmin
        .from('direct_messages')
        .select('*', { count: 'exact' })
        .in('conversation_id', sharedConversationIds);

      if (cursor) {
        query = query.lt('created_at', cursor);
      }

      query = query.order('created_at', { ascending: false }).range(offset, offset + limit - 1);
      const { data, count, error } = await query;
      if (error) throw error;

      const users = await getUsersByIds([currentUserId, otherUserId]);
      const normalized = normalizeMessages({ rows: data || [], participants: sharedParticipants, users });

      return success(res, {
        data: normalized,
        count,
        page: Math.floor(offset / limit) + 1,
        limit,
        nextCursor: normalized.length > 0 ? normalized[normalized.length - 1].created_at : null
      });
    } catch (error) {
      return next(error);
    }
  },
  create: async (req, res, next) => {
    try {
      const senderId = req.appUser.id;
      const { receiver_id: receiverId, message_body: messageBody } = req.body;

      const conversationId = await findOrCreateConversation(senderId, receiverId);

      const { data, error } = await supabaseAdmin
        .from('direct_messages')
        .insert({
          conversation_id: conversationId,
          sender_id: senderId,
          body: messageBody
        })
        .select('*')
        .single();

      if (error) throw error;

      const responsePayload = {
        id: data.id,
        conversation_id: data.conversation_id,
        sender_id: data.sender_id,
        receiver_id: receiverId,
        message_body: data.body,
        is_read: Boolean(data.read_at),
        created_at: data.created_at
      };

      notificationService.notifyMessageSent(responsePayload).catch(e => {
        console.error('Notification dispatch failed for message:', e);
      });

      return success(
        res,
        responsePayload,
        'DirectMessage created successfully',
        201
      );
    } catch (error) {
      return next(error);
    }
  },
  // getById and remove override generic CRUD handlers that let any authenticated
  // user read or delete a message from a conversation they are not part of.
  getById: async (req, res, next) => {
    try {
      const message = await accessService.ensureIsConversationParticipant(req.appUser, req.params.id);
      return success(res, message);
    } catch (error) {
      return next(error);
    }
  },
  remove: async (req, res, next) => {
    try {
      await accessService.ensureIsConversationParticipant(req.appUser, req.params.id);
      const data = await directMessageModel.remove(req.params.id);
      return success(res, data, 'DirectMessage deleted successfully');
    } catch (error) {
      return next(error);
    }
  },
  update: async (req, res, next) => {
    try {
      await accessService.ensureIsConversationParticipant(req.appUser, req.params.id);

      // Read state is the only mutable part of a delivered message. The previous
      // blocklist let body, sender_id and conversation_id through, so a participant
      // could rewrite the text and attribution of someone else's message in place.
      const payload = {};
      if (typeof req.body.is_read === 'boolean') {
        payload.read_at = req.body.is_read ? new Date().toISOString() : null;
      }

      if (!Object.keys(payload).length) {
        throw createHttpError(400, 'Only is_read can be updated on a message');
      }

      const { data, error } = await supabaseAdmin
        .from('direct_messages')
        .update(payload)
        .eq('id', req.params.id)
        .select('*')
        .single();
      if (error) throw error;

      return success(res, data, 'DirectMessage updated successfully');
    } catch (error) {
      return next(error);
    }
  }
};
