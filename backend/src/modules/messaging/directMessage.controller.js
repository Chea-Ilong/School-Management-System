import { createCrudController } from '../../shared/crud/_crud.controller.js';
import { conversationModel } from './conversation.model.js';
import { directMessageModel } from './directMessage.model.js';
import { messagingService } from './messaging.service.js';
import { getPagination, toCursorPage } from '../../shared/utils/pagination.js';
import { success } from '../../shared/utils/apiResponse.js';
import { userModel } from '../users/user.model.js';
import { notificationService } from '../notifications/notification.service.js';
import { accessService } from '../../shared/access/access.service.js';
import { createHttpError } from '../../shared/utils/httpError.js';

const baseController = createCrudController(directMessageModel, { resourceName: 'DirectMessage', withListFilters: true });

const PAGINATION_OPTIONS = {
  defaultSortBy: 'created_at',
  allowedSortBy: ['created_at']
};

const emptyPage = (limit) => ({ data: [], count: 0, page: 1, limit, nextCursor: null });

export const directMessageController = {
  ...baseController,
  contacts: async (req, res, next) => {
    try {
      let contacts = await userModel.getContactsExcept(req.appUser.id);

      if (req.appUser.role !== 'admin' && !contacts.some((user) => user.role === 'admin')) {
        const merged = [...(await userModel.getAdminContactsExcept(req.appUser.id)), ...contacts];
        contacts = merged.filter((item, index) => merged.findIndex((candidate) => candidate.id === item.id) === index);
      }

      return success(res, contacts);
    } catch (error) {
      return next(error);
    }
  },
  list: async (req, res, next) => {
    try {
      const pagination = getPagination(req, PAGINATION_OPTIONS);
      const conversationIds = await conversationModel.getIdsByUserId(req.appUser.id);
      if (!conversationIds.length) {
        return success(res, emptyPage(pagination.limit));
      }

      const { data: rows, count } = await directMessageModel.getPageByConversationIds(conversationIds, pagination);
      const participants = await conversationModel.getParticipants(conversationIds);
      const users = await userModel.getSummariesByIds([
        ...participants.map((row) => row.user_id),
        ...rows.map((row) => row.sender_id)
      ]);

      const data = messagingService.toThreadMessages({ rows, participants, users });
      return success(res, toCursorPage({ data, count }, pagination));
    } catch (error) {
      return next(error);
    }
  },
  thread: async (req, res, next) => {
    try {
      const currentUserId = req.appUser.id;
      const otherUserId = req.params.userId;
      const pagination = getPagination(req, PAGINATION_OPTIONS);

      const currentConversationIds = await conversationModel.getIdsByUserId(currentUserId);
      const participants = await conversationModel.getParticipants(currentConversationIds);
      const sharedConversationIds = [
        ...new Set(participants.filter((row) => row.user_id === otherUserId).map((row) => row.conversation_id))
      ];

      if (!sharedConversationIds.length) {
        return success(res, emptyPage(pagination.limit));
      }

      // A thread is always newest first, whatever sortOrder the client sends.
      const { data: rows, count } = await directMessageModel.getPageByConversationIds(sharedConversationIds, {
        ...pagination,
        sortBy: 'created_at',
        sortOrder: 'desc'
      });
      const users = await userModel.getSummariesByIds([currentUserId, otherUserId]);

      const data = messagingService.toThreadMessages({ rows, participants, users });
      return success(res, toCursorPage({ data, count }, pagination));
    } catch (error) {
      return next(error);
    }
  },
  create: async (req, res, next) => {
    try {
      const senderId = req.appUser.id;
      const { receiver_id: receiverId, message_body: messageBody } = req.body;

      const conversationId = await messagingService.findOrCreateConversation(senderId, receiverId);
      const data = await directMessageModel.create({
        conversation_id: conversationId,
        sender_id: senderId,
        body: messageBody
      });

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

      const data = await directMessageModel.update(req.params.id, payload);
      return success(res, data, 'DirectMessage updated successfully');
    } catch (error) {
      return next(error);
    }
  }
};
