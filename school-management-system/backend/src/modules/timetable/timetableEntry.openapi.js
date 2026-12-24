import { genericId, dateTimeField, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

export const examples = {
  TimetableEntry: {
    id: '80808080-8080-4080-8080-808080808080',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    day_of_week: 1,
    start_time: '08:30:00',
    end_time: '09:30:00',
    room: '201',
    period_label: 'Period 1'
  }
};

export default {
  examples,
  tagDescriptions: {
    Timetable: 'Class timetable entries.'
  },
  operations: {
    'GET /api/timetable': {
      summary: 'List timetable entries',
      roles: SCHOOL,
      scope: 'Teachers see the lessons they teach; students those of their enrolled classes.',
      list: 'array',
      filters: ['class_subject_id', 'day_of_week', 'room'],
      returns: 'TimetableEntry'
    },
    'POST /api/timetable': {
      summary: 'Create a timetable entry',
      notes: 'A weekly repeating slot. `end_time` must be after `start_time`. Overlapping slots are not detected.',
      roles: ADMIN,
      body: 'TimetableEntryCreateRequest',
      returns: 'TimetableEntry',
      conflict: 'The class subject already has this exact slot'
    },
    'GET /api/timetable/{id}': {
      summary: 'Get a timetable entry',
      roles: SCHOOL,
      scope: 'Teachers see the lessons they teach; students those of their enrolled classes.',
      returns: 'TimetableEntry'
    },
    'PUT /api/timetable/{id}': {
      summary: 'Update a timetable entry',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'TimetableEntryUpdateRequest',
      returns: 'TimetableEntry',
      conflict: 'The class subject already has this exact slot'
    },
    'DELETE /api/timetable/{id}': {
      summary: 'Delete a timetable entry',
      notes: 'Returns the deleted row.',
      roles: ADMIN,
      returns: 'TimetableEntry'
    }
  },
  schemas: {
    TimetableEntry: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7, description: '1 is Monday, 7 is Sunday.' },
        start_time: { type: 'string', example: '08:30:00' },
        end_time: { type: 'string', example: '09:30:00' },
        room: { type: 'string', nullable: true },
        period_label: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    TimetableEntryCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'day_of_week', 'start_time', 'end_time'],
      properties: {
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7, description: '1 is Monday, 7 is Sunday.' },
        start_time: { type: 'string', example: '08:30:00' },
        end_time: { type: 'string', example: '09:30:00' },
        room: { type: 'string', maxLength: 120 },
        period_label: { type: 'string', maxLength: 120 }
      }
    },
    TimetableEntryUpdateRequest: {
      type: 'object',
      properties: {
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7, description: '1 is Monday, 7 is Sunday.' },
        start_time: { type: 'string', example: '08:30:00' },
        end_time: { type: 'string', example: '09:30:00' },
        room: { type: 'string', maxLength: 120 },
        period_label: { type: 'string', maxLength: 120 }
      }
    }
  },
  requestExamples: {
    TimetableEntryCreateRequest: {
      class_subject_id: '66666666-6666-4666-8666-666666666666',
      day_of_week: 1,
      start_time: '08:30:00',
      end_time: '09:30:00',
      room: '201',
      period_label: 'Period 1'
    },
    TimetableEntryUpdateRequest: { room: '203', period_label: 'Period 2' }
  }
};
