import { genericId, dateTimeField, roleEnum, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

export const examples = {
  CalendarEvent: {
    id: '81818181-8181-4181-8181-818181818181',
    title: 'Science Midterm',
    event_type: 'exam',
    starts_at: '2026-04-15T09:00:00.000Z',
    ends_at: '2026-04-15T10:30:00.000Z',
    location: 'Room 201'
  }
};

export default {
  examples,
  tagDescriptions: {
    'Calendar Events': 'School calendar events and role-scoped event visibility.'
  },
  operations: {
    'GET /api/calendar-events': {
      summary: 'List calendar events',
      notes: 'Sorted by start time. Filters apply to admins only. There is no pagination.',
      roles: SCHOOL,
      scope: 'Teachers and students only see events aimed at everyone or their role, and at no class or one of theirs.',
      list: 'array',
      filters: ['event_type', 'target_role', 'class_id'],
      returns: 'CalendarEvent'
    },
    'POST /api/calendar-events': {
      summary: 'Create a calendar event',
      notes: '`ends_at` may not be before `starts_at`.',
      roles: ADMIN,
      body: 'CalendarEventCreateRequest',
      returns: 'CalendarEvent'
    },
    'GET /api/calendar-events/{id}': {
      summary: 'Get a calendar event',
      roles: SCHOOL,
      scope: 'Teachers and students only see events aimed at everyone or their role, and at no class or one of theirs.',
      returns: 'CalendarEvent'
    },
    'PUT /api/calendar-events/{id}': {
      summary: 'Update a calendar event',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'CalendarEventUpdateRequest',
      returns: 'CalendarEvent'
    },
    'DELETE /api/calendar-events/{id}': {
      summary: 'Delete a calendar event',
      notes: 'Returns the deleted row.',
      roles: ADMIN,
      returns: 'CalendarEvent'
    }
  },
  schemas: {
    CalendarEvent: {
      type: 'object',
      properties: {
        id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string', nullable: true },
        class_id: { ...genericId, nullable: true },
        target_role: { type: 'string', enum: roleEnum, nullable: true },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    CalendarEventCreateRequest: {
      type: 'object',
      required: ['title', 'event_type', 'starts_at', 'ends_at'],
      properties: {
        title: { type: 'string' },
        description: { type: 'string', maxLength: 2000 },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string', maxLength: 200 },
        class_id: { ...genericId, nullable: true },
        target_role: { type: 'string', enum: roleEnum, nullable: true }
      }
    },
    CalendarEventUpdateRequest: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string', maxLength: 2000 },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string', maxLength: 200 },
        class_id: { ...genericId, nullable: true },
        target_role: { type: 'string', enum: roleEnum, nullable: true }
      }
    }
  },
  requestExamples: {
    CalendarEventCreateRequest: {
      title: 'Science Midterm',
      event_type: 'exam',
      starts_at: '2026-04-15T09:00:00.000Z',
      ends_at: '2026-04-15T10:30:00.000Z',
      location: 'Room 201'
    },
    CalendarEventUpdateRequest: { location: 'Room 203' }
  }
};
