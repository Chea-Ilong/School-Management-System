import { genericId, dateField, dateTimeField, ADMIN, STAFF, SCHOOL } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/students': {
      summary: 'List student profiles',
      roles: STAFF,
      scope: 'Teachers only see students enrolled in their classes.',
      list: 'adminPaged',
      filters: ['user_id', 'student_code', 'gender'],
      returns: 'Student'
    },
    'POST /api/students': {
      summary: 'Create a student profile',
      notes: 'Create the login first with `POST /api/users`, using the role `student`.',
      roles: ADMIN,
      body: 'StudentCreateRequest',
      returns: 'Student',
      conflict: 'The student code is in use, or the user already has a student profile'
    },
    'GET /api/students/{id}': {
      summary: 'Get a student profile',
      roles: SCHOOL,
      scope: 'Teachers are limited to students in their classes; students to their own record.',
      returns: 'Student'
    },
    'PUT /api/students/{id}': {
      summary: 'Update a student profile',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'StudentUpdateRequest',
      returns: 'Student',
      conflict: 'The student code is in use, or the user already has a student profile'
    },
    'DELETE /api/students/{id}': {
      summary: 'Delete a student profile',
      notes: 'Returns the deleted row. Also deletes their enrollments, attendance, submissions, grades, quiz attempts and report cards. The login is kept.',
      roles: ADMIN,
      returns: 'Student'
    },
    'GET /api/students/{id}/attendance': {
      summary: "List a student's attendance",
      roles: SCHOOL,
      scope: 'Teachers are limited to students in their classes; students to their own record.',
      list: 'array',
      returns: 'Attendance'
    },
    'GET /api/students/{id}/grades': {
      summary: "List a student's grades",
      roles: SCHOOL,
      scope: 'Teachers are limited to students in their classes; students to their own record.',
      list: 'array',
      returns: 'Grade'
    }
  },
  schemas: {
    Student: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: { ...dateField, nullable: true },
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
        gender: { type: 'string', maxLength: 50 },
        phone: { type: 'string', maxLength: 50 },
        address: { type: 'string', maxLength: 300 }
      }
    },
    StudentUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        student_code: { type: 'string' },
        date_of_birth: dateField,
        gender: { type: 'string', maxLength: 50 },
        phone: { type: 'string', maxLength: 50 },
        address: { type: 'string', maxLength: 300 }
      }
    }
  },
  requestExamples: {
    StudentCreateRequest: { user_id: '33333333-3333-4333-8333-333333333333', student_code: 'STU-1009', date_of_birth: '2012-09-18' },
    StudentUpdateRequest: { student_code: 'STU-1009', phone: '+1-555-2000' }
  }
};
