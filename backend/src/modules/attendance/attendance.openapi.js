import { genericId, dateField, dateTimeField, STAFF, TEACHER } from '../../shared/docs/schemaFields.js';

// 'excused' is only ever written by approving a leave request.
const markableStatusEnum = ['present', 'absent', 'late'];
const statusEnum = [...markableStatusEnum, 'excused'];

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
  operations: {
    'GET /api/attendance': {
      summary: 'List attendance',
      roles: STAFF,
      scope: 'Teachers only see records they marked themselves, in classes they teach.',
      list: 'adminPaged',
      filters: ['student_id', 'class_id', 'date', 'status'],
      returns: 'Attendance'
    },
    'POST /api/attendance': {
      summary: "Mark a student's attendance",
      notes: 'Marking a student absent notifies the student and their parents.',
      roles: TEACHER,
      scope: 'Only for a class they teach and a student enrolled in it.',
      body: 'AttendanceCreateRequest',
      returns: 'Attendance',
      conflict: 'Attendance is already marked for this student, class and date'
    },
    'PUT /api/attendance/{id}': {
      summary: 'Correct an attendance record',
      notes: 'Send only the fields to change.',
      roles: STAFF,
      scope: 'Teachers are limited to classes they teach.',
      body: 'AttendanceUpdateRequest',
      returns: 'Attendance',
      conflict: 'Attendance is already marked for this student, class and date'
    }
  },
  schemas: {
    Attendance: {
      type: 'object',
      properties: {
        id: genericId,
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: statusEnum },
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
        status: { type: 'string', enum: markableStatusEnum }
      }
    },
    AttendanceUpdateRequest: {
      type: 'object',
      properties: {
        student_id: genericId,
        class_id: genericId,
        date: dateField,
        status: { type: 'string', enum: markableStatusEnum }
      }
    }
  },
  requestExamples: {
    AttendanceCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', class_id: '44444444-4444-4444-8444-444444444444', date: '2026-03-31', status: 'present' },
    AttendanceUpdateRequest: { status: 'late' }
  }
};
