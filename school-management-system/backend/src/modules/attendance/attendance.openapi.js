import { genericId, dateField, dateTimeField } from '../../shared/docs/schemaFields.js';

const statusAttendanceEnum = ['present', 'absent', 'late', 'excused'];

export const examples = {
  Attendance: {
    id: '58585858-5858-4858-8858-585858585858',
    student_id: '22222222-2222-4222-8222-222222222222',
    class_id: '44444444-4444-4444-8444-444444444444',
    date: '2026-03-31',
    status: 'present'
  }
};

export default {
  examples,
  tagDescriptions: {
    Attendance: 'Attendance creation, updates, and role-scoped attendance retrieval.'
  },
  resourceSchemas: {
    attendance: 'Attendance'
  },
  requestSchemas: {
    'POST /api/attendance': 'AttendanceCreateRequest',
    'PUT /api/attendance/{id}': 'AttendanceUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/attendance': 'Admin and teacher roles; creation is teacher-only.'
  },
  schemas: {
    Attendance: {
      type: 'object',
      properties: {
        id: genericId,
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: statusAttendanceEnum },
        marked_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    AttendanceCreateRequest: {
      type: 'object',
      required: ['student_id', 'class_id', 'date', 'status'],
      properties: {
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: statusAttendanceEnum },
        marked_by: genericId
      }
    },
    AttendanceUpdateRequest: {
      type: 'object',
      properties: {
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: statusAttendanceEnum },
        marked_by: genericId
      }
    }
  },
  requestExamples: {
    AttendanceCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', class_id: '44444444-4444-4444-8444-444444444444', date: '2026-03-31', status: 'present' },
    AttendanceUpdateRequest: { status: 'late' }
  },
  responseExamples: {
    'POST /api/attendance': examples.Attendance
  }
};
