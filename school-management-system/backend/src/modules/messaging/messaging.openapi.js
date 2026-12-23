import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';
import { examples as userExamples } from '../users/user.openapi.js';

export const examples = {
  DirectMessage: {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    conversation_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    sender_id: '11111111-1111-4111-8111-111111111111',
    receiver_id: '99999999-9999-4999-8999-999999999999',
    message_body: 'Hello, please review today homework.',
    is_read: false
  }
};

export default {
  examples,
  tagDescriptions: {
    'Direct Messages': 'One-to-one messaging, contact lists, and conversation threads.'
  },
  resourceSchemas: {
    'direct-messages': 'DirectMessage'
  },
  requestSchemas: {
    'POST /api/direct-messages': 'DirectMessageCreateRequest',
    'PUT /api/direct-messages/{id}': 'DirectMessageUpdateRequest'
  },
  responseSchemas: {
    'GET /api/direct-messages/contacts': 'User'
  },
  roleNotesByOperation: {
    'GET /api/direct-messages/{id}': 'Participants of the conversation only.',
    'PUT /api/direct-messages/{id}': 'Participants only, and only to set read state.',
    'DELETE /api/direct-messages/{id}': 'Participants of the conversation only.'
  },
  roleNotesByPrefix: {
    '/api/direct-messages': 'Admin, parent, student, and teacher roles.'
  },
  schemas: {
    DirectMessage: {
      type: 'object',
      properties: {
        id: genericId,
        conversation_id: genericId,
        sender_id: genericId,
        receiver_id: { ...genericId, nullable: true },
        message_body: { type: 'string' },
        is_read: { type: 'boolean' },
        created_at: dateTimeField,
        sender: { $ref: '#/components/schemas/User' },
        receiver: { $ref: '#/components/schemas/User' }
      }
    },
    DirectMessageCreateRequest: {
      type: 'object',
      required: ['receiver_id', 'message_body'],
      properties: {
        receiver_id: genericId,
        message_body: { type: 'string' }
      }
    },
    DirectMessageUpdateRequest: {
      type: 'object',
      description: 'Read state is the only mutable field; message body and attribution are immutable once delivered.',
      properties: {
        is_read: { type: 'boolean' }
      },
      additionalProperties: false
    }
  },
  requestExamples: {
    DirectMessageCreateRequest: { receiver_id: '99999999-9999-4999-8999-999999999999', message_body: 'Please check class announcement.' },
    DirectMessageUpdateRequest: { is_read: true }
  },
  responseExamples: {
    'GET /api/direct-messages/contacts': [userExamples.User],
    'POST /api/direct-messages': examples.DirectMessage
  }
};
