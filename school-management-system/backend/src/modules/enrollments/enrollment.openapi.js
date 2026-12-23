import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Enrollment: {
    id: '57575757-5757-4757-8757-575757575757',
    student_id: '22222222-2222-4222-8222-222222222222',
    class_id: '44444444-4444-4444-8444-444444444444'
  }
};

export default {
  examples,
  tagDescriptions: {
    Enrollments: 'Student enrollment records.'
  },
  resourceSchemas: {
    enrollments: 'Enrollment'
  },
  requestSchemas: {
    'POST /api/enrollments': 'EnrollmentCreateRequest'
  },
  roleNotesByPrefix: {
    '/api/enrollments': 'Admin, teacher, and student roles; writes are admin-only.'
  },
  schemas: {
    Enrollment: {
      type: 'object',
      properties: {
        id: genericId,
        student_id: genericId,
        class_id: genericId,
        enrolled_at: dateTimeField
      }
    },
    EnrollmentCreateRequest: {
      type: 'object',
      required: ['student_id', 'class_id'],
      properties: {
        student_id: genericId,
        class_id: genericId
      }
    }
  },
  requestExamples: {
    EnrollmentCreateRequest: { student_id: '22222222-2222-4222-8222-222222222222', class_id: '44444444-4444-4444-8444-444444444444' }
  },
  responseExamples: {
    'POST /api/enrollments': examples.Enrollment
  }
};
