import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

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
  resourceSchemas: {
    timetable: 'TimetableEntry'
  },
  requestSchemas: {
    'POST /api/timetable': 'TimetableEntryCreateRequest',
    'PUT /api/timetable/{id}': 'TimetableEntryUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/timetable': 'Admin, teacher, and student roles; writes are admin-only.'
  },
  schemas: {
    TimetableEntry: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7 },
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
        day_of_week: { type: 'integer', minimum: 1, maximum: 7 },
        start_time: { type: 'string', example: '08:30:00' },
        end_time: { type: 'string', example: '09:30:00' },
        room: { type: 'string' },
        period_label: { type: 'string' }
      }
    },
    TimetableEntryUpdateRequest: {
      type: 'object',
      properties: {
        class_subject_id: genericId,
        day_of_week: { type: 'integer', minimum: 1, maximum: 7 },
        start_time: { type: 'string' },
        end_time: { type: 'string' },
        room: { type: 'string' },
        period_label: { type: 'string' }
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
  },
  responseExamples: {
    'POST /api/timetable': examples.TimetableEntry
  }
};
