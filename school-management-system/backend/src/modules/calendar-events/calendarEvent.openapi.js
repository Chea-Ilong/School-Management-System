import { genericId, dateTimeField, targetRoleEnum } from '../../shared/docs/schemaFields.js';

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
  resourceSchemas: {
    'calendar-events': 'CalendarEvent'
  },
  requestSchemas: {
    'POST /api/calendar-events': 'CalendarEventCreateRequest',
    'PUT /api/calendar-events/{id}': 'CalendarEventUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/calendar-events': 'Admin, teacher, and student roles; writes are admin-only.'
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
        target_role: { type: 'string', enum: targetRoleEnum, nullable: true },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    CalendarEventCreateRequest: {
      type: 'object',
      required: ['title', 'event_type', 'starts_at', 'ends_at'],
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string' },
        class_id: genericId,
        target_role: { type: 'string', enum: targetRoleEnum }
      }
    },
    CalendarEventUpdateRequest: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        event_type: { type: 'string', enum: ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'] },
        starts_at: dateTimeField,
        ends_at: dateTimeField,
        location: { type: 'string' },
        class_id: genericId,
        target_role: { type: 'string', enum: targetRoleEnum }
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
  },
  responseExamples: {
    'POST /api/calendar-events': examples.CalendarEvent
  }
};
