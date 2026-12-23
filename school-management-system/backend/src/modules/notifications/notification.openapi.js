import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Notification: {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    user_id: '99999999-9999-4999-8999-999999999999',
    title: 'New Grade Posted',
    message: 'Your science grade is now available.',
    type: 'academic',
    is_read: false
  }
};

export default {
  examples,
  tagDescriptions: {
    Notifications: 'User notifications and read state.'
  },
  resourceSchemas: {
    notifications: 'Notification'
  },
  requestSchemas: {
    'POST /api/notifications': 'NotificationCreateRequest',
    'PUT /api/notifications/{id}': 'NotificationUpdateRequest'
  },
  roleNotesByOperation: {
    'GET /api/notifications/{id}': 'The recipient of the notification, or an admin.',
    'PUT /api/notifications/{id}': 'The recipient may only flip is_read; an admin may edit any field.',
    'DELETE /api/notifications/{id}': 'The recipient of the notification, or an admin.'
  },
  roleNotesByPrefix: {
    '/api/notifications': 'Admin, parent, student, and teacher roles; creation is admin-only.'
  },
  schemas: {
    Notification: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        title: { type: 'string' },
        message: { type: 'string' },
        type: { type: 'string', enum: ['system', 'message', 'billing', 'academic', 'attendance', 'leave'] },
        is_read: { type: 'boolean' },
        link: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    NotificationCreateRequest: {
      type: 'object',
      required: ['user_id', 'title', 'message', 'type'],
      properties: {
        user_id: genericId,
        title: { type: 'string' },
        message: { type: 'string' },
        type: { type: 'string', enum: ['system', 'message', 'billing', 'academic', 'attendance', 'leave'] },
        is_read: { type: 'boolean' },
        link: { type: 'string' }
      }
    },
    NotificationUpdateRequest: {
      type: 'object',
      description:
        'Recipients may only flip is_read; the other fields are accepted from an admin. A recipient may only address their own notifications.',
      properties: {
        title: { type: 'string' },
        message: { type: 'string' },
        type: { type: 'string', enum: ['system', 'message', 'billing', 'academic', 'attendance', 'leave'] },
        is_read: { type: 'boolean' },
        link: { type: 'string' }
      }
    }
  },
  requestExamples: {
    NotificationCreateRequest: { user_id: '99999999-9999-4999-8999-999999999999', title: 'Fee Reminder', message: 'Invoice due next week', type: 'billing' },
    NotificationUpdateRequest: { is_read: true }
  }
};
