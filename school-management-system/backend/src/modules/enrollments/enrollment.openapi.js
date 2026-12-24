import { genericId, dateTimeField, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/enrollments': {
      summary: 'List enrollments',
      notes: 'Filters are ignored for students.',
      roles: SCHOOL,
      scope: 'Teachers see enrollments in classes they teach; students their own.',
      list: 'adminPaged',
      filters: ['student_id', 'class_id'],
      returns: 'Enrollment'
    },
    'POST /api/enrollments': {
      summary: 'Enroll a student in a class',
      notes: 'There is no update route: to move a student, delete the enrollment and create another.',
      roles: ADMIN,
      body: 'EnrollmentCreateRequest',
      returns: 'Enrollment',
      conflict: 'The student is already enrolled in this class'
    },
    'DELETE /api/enrollments/{id}': {
      summary: 'Remove a student from a class',
      notes: 'Returns the deleted row. Attendance, grades and report cards are kept.',
      roles: ADMIN,
      returns: 'Enrollment'
    }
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
  }
};
