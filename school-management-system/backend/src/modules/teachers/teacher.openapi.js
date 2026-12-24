import { genericId, dateTimeField, ADMIN, STAFF } from '../../shared/docs/schemaFields.js';

export const examples = {
  Teacher: {
    id: '56565656-5656-4656-8656-565656565656',
    user_id: '11111111-1111-4111-8111-111111111111',
    teacher_code: 'TCH-2001',
    specialization: 'Science',
    phone: '+1-555-3030',
    created_at: '2026-03-31T10:00:00.000Z'
  }
};

export default {
  examples,
  tagDescriptions: {
    Teachers: 'Teacher profiles.'
  },
  operations: {
    'GET /api/teachers': {
      summary: 'List teacher profiles',
      roles: ADMIN,
      list: 'paged',
      filters: ['user_id', 'teacher_code', 'specialization'],
      returns: 'Teacher'
    },
    'POST /api/teachers': {
      summary: 'Create a teacher profile',
      notes: 'Create the login first with `POST /api/users`, using the role `teacher`.',
      roles: ADMIN,
      body: 'TeacherCreateRequest',
      returns: 'Teacher',
      conflict: 'The teacher code is in use, or the user already has a teacher profile'
    },
    'GET /api/teachers/{id}': {
      summary: 'Get a teacher profile',
      roles: STAFF,
      scope: 'A teacher may read any teacher profile.',
      returns: 'Teacher'
    },
    'PUT /api/teachers/{id}': {
      summary: 'Update a teacher profile',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'TeacherUpdateRequest',
      returns: 'Teacher',
      conflict: 'The teacher code is in use, or the user already has a teacher profile'
    },
    'DELETE /api/teachers/{id}': {
      summary: 'Delete a teacher profile',
      notes: 'Returns the deleted row. Also deletes the class subjects they teach, with all coursework under them. The login is kept.',
      roles: ADMIN,
      returns: 'Teacher'
    }
  },
  schemas: {
    Teacher: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        teacher_code: { type: 'string' },
        specialization: { type: 'string', nullable: true },
        phone: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    TeacherCreateRequest: {
      type: 'object',
      required: ['user_id', 'teacher_code'],
      properties: {
        user_id: genericId,
        teacher_code: { type: 'string' },
        specialization: { type: 'string', maxLength: 150 },
        phone: { type: 'string', maxLength: 50 }
      }
    },
    TeacherUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        teacher_code: { type: 'string' },
        specialization: { type: 'string', maxLength: 150 },
        phone: { type: 'string', maxLength: 50 }
      }
    }
  },
  requestExamples: {
    TeacherCreateRequest: { user_id: '11111111-1111-4111-8111-111111111111', teacher_code: 'TCH-2001', specialization: 'Science', phone: '+1-555-3030' },
    TeacherUpdateRequest: { specialization: 'Integrated Science', phone: '+1-555-3031' }
  }
};
