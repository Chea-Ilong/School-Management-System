import { genericId, dateField, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Student: {
    id: '22222222-2222-4222-8222-222222222222',
    user_id: '33333333-3333-4333-8333-333333333333',
    student_code: 'STU-1001',
    date_of_birth: '2012-05-20',
    phone: '+1-555-1010'
  }
};

export default {
  examples,
  tagDescriptions: {
    Students: 'Student profiles plus student attendance and grade subresources.'
  },
  resourceSchemas: {
    students: 'Student'
  },
  requestSchemas: {
    'POST /api/students': 'StudentCreateRequest',
    'PUT /api/students/{id}': 'StudentUpdateRequest'
  },
  roleNotesByOperation: {
    'GET /api/students': 'Admin and teacher roles; teachers only see students enrolled in their assigned classes.',
    'POST /api/students': 'Admin only.',
    'PUT /api/students/{id}': 'Admin only.',
    'DELETE /api/students/{id}': 'Admin only.',
    'GET /api/students/{id}': 'Admin, teacher, and student roles; teachers are limited to their own classes and students to their own record.',
    'GET /api/students/{id}/attendance': 'Admin, teacher, and student roles; teachers are limited to their own classes and students to their own record.',
    'GET /api/students/{id}/grades': 'Admin, teacher, and student roles; teachers are limited to their own classes and students to their own record.'
  },
  roleNotesByPrefix: {
    '/api/students': 'Role-scoped: admin manages student records; teacher and student access is limited to their own classes or record.'
  },
  schemas: {
    Student: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: dateField,
        gender: { type: 'string', nullable: true },
        phone: { type: 'string', nullable: true },
        address: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    StudentCreateRequest: {
      type: 'object',
      required: ['user_id', 'student_code'],
      properties: {
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: dateField,
        gender: { type: 'string' },
        phone: { type: 'string' },
        address: { type: 'string' }
      }
    },
    StudentUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: dateField,
        gender: { type: 'string' },
        phone: { type: 'string' },
        address: { type: 'string' }
      }
    }
  },
  requestExamples: {
    StudentCreateRequest: { user_id: '33333333-3333-4333-8333-333333333333', student_code: 'STU-1009', date_of_birth: '2012-09-18' },
    StudentUpdateRequest: { student_code: 'STU-1009', phone: '+1-555-2000' }
  },
  responseExamples: {
    'POST /api/students': examples.Student
  }
};
