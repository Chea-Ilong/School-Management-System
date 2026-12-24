import { genericId, dateTimeField, ADMIN, EVERYONE } from '../../shared/docs/schemaFields.js';

const OWN_NOTIFICATIONS = 'Only your own, unless you are an admin.';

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
  operations: {
    'GET /api/notifications': {
      summary: 'List notifications',
      roles: EVERYONE,
      scope: 'Everyone but an admin only sees their own. An admin sees all, and can narrow with `user_id`.',
      list: 'cursor',
      sortBy: ['created_at'],
      filters: ['user_id', 'is_read'],
      returns: 'Notification'
    },
    'POST /api/notifications': {
      summary: 'Send a notification to a user',
      notes: 'Most notifications are created by the server when something happens, such as a new grade.',
      roles: ADMIN,
      body: 'NotificationCreateRequest',
      returns: 'Notification'
    },
    'PUT /api/notifications/read-all': {
      summary: 'Mark all your notifications as read',
      roles: EVERYONE,
      returns: null
    },
    'GET /api/notifications/{id}': {
      summary: 'Get a notification',
      roles: EVERYONE,
      scope: OWN_NOTIFICATIONS,
      returns: 'Notification'
    },
    'PUT /api/notifications/{id}': {
      summary: 'Mark a notification as read or unread',
      notes: 'An admin can change every field. For anyone else only `is_read` is used, and leaving it out marks the notification unread.',
      roles: EVERYONE,
      scope: OWN_NOTIFICATIONS,
      body: 'NotificationUpdateRequest',
      returns: 'Notification'
    },
    'DELETE /api/notifications/{id}': {
      summary: 'Delete a notification',
      notes: 'Returns the deleted row.',
      roles: EVERYONE,
      scope: OWN_NOTIFICATIONS,
      returns: 'Notification'
    }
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
