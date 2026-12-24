import { genericId, dateTimeField, EVERYONE, roleEnum } from '../../shared/docs/schemaFields.js';

const OWN_CONVERSATIONS = 'Only conversations you take part in, admins included.';
const RECORD_NOTE = 'Returns the stored row, so the text is `body` and the read state is `read_at`.';

export const examples = {
  Contact: {
    id: '99999999-9999-4999-8999-999999999999',
    full_name: 'Alex Carter',
    role: 'teacher',
    email: 'teacher@school.local'
  },
  DirectMessageRecord: {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    conversation_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    sender_id: '11111111-1111-4111-8111-111111111111',
    body: 'Hello, please review today homework.',
    read_at: '2026-03-31T10:05:00.000Z',
    created_at: '2026-03-31T10:00:00.000Z'
  },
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
  operations: {
    'GET /api/direct-messages': {
      summary: 'List your messages',
      notes: 'Every message sent to or by you, across all conversations.',
      roles: EVERYONE,
      scope: OWN_CONVERSATIONS,
      list: 'cursor',
      sortBy: ['created_at'],
      returns: 'DirectMessage'
    },
    'POST /api/direct-messages': {
      summary: 'Send a message',
      notes: 'Starts the conversation if there is none yet, and notifies the receiver.',
      roles: EVERYONE,
      body: 'DirectMessageCreateRequest',
      returns: 'DirectMessage'
    },
    'GET /api/direct-messages/contacts': {
      summary: 'List the people you can message',
      notes: 'Everyone except yourself, sorted by name.',
      roles: EVERYONE,
      list: 'array',
      returns: 'Contact'
    },
    'GET /api/direct-messages/thread/{userId}': {
      summary: 'List messages with one person',
      notes: 'Newest first. Empty, not 404, when there is no conversation yet.',
      roles: EVERYONE,
      scope: OWN_CONVERSATIONS,
      list: 'cursor',
      returns: 'DirectMessage'
    },
    'GET /api/direct-messages/{id}': {
      summary: 'Get a message',
      notes: RECORD_NOTE,
      roles: EVERYONE,
      scope: OWN_CONVERSATIONS,
      returns: 'DirectMessageRecord'
    },
    'PUT /api/direct-messages/{id}': {
      summary: 'Mark a message as read or unread',
      notes: `Nothing else about a message can be changed. ${RECORD_NOTE}`,
      roles: EVERYONE,
      scope: OWN_CONVERSATIONS,
      body: 'DirectMessageUpdateRequest',
      returns: 'DirectMessageRecord'
    },
    'DELETE /api/direct-messages/{id}': {
      summary: 'Delete a message',
      notes: `Deletes it for both people. ${RECORD_NOTE}`,
      roles: EVERYONE,
      scope: OWN_CONVERSATIONS,
      returns: 'DirectMessageRecord'
    }
  },
  schemas: {
    Contact: {
      type: 'object',
      properties: {
        id: genericId,
        full_name: { type: 'string' },
        role: { type: 'string', enum: roleEnum },
        email: { type: 'string', format: 'email' }
      }
    },
    DirectMessageRecord: {
      type: 'object',
      properties: {
        id: genericId,
        conversation_id: genericId,
        sender_id: genericId,
        body: { type: 'string' },
        read_at: { ...dateTimeField, nullable: true },
        created_at: dateTimeField
      }
    },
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
        sender: { allOf: [{ $ref: '#/components/schemas/UserSummary' }], nullable: true, description: 'Not included when sending.' },
        receiver: { allOf: [{ $ref: '#/components/schemas/UserSummary' }], nullable: true, description: 'Not included when sending.' }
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
      required: ['is_read'],
      properties: {
        is_read: { type: 'boolean' }
      },
      additionalProperties: false
    }
  },
  requestExamples: {
    DirectMessageCreateRequest: { receiver_id: '99999999-9999-4999-8999-999999999999', message_body: 'Please check class announcement.' },
    DirectMessageUpdateRequest: { is_read: true }
  }
};
