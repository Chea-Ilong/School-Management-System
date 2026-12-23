import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export default {
  tagDescriptions: {
    Teachers: 'Teacher profiles.'
  },
  resourceSchemas: {
    teachers: 'Teacher'
  },
  requestSchemas: {
    'POST /api/teachers': 'TeacherCreateRequest',
    'PUT /api/teachers/{id}': 'TeacherUpdateRequest'
  },
  roleNotesByOperation: {
    'GET /api/teachers': 'Admin only.',
    'POST /api/teachers': 'Admin only.',
    'PUT /api/teachers/{id}': 'Admin only.',
    'DELETE /api/teachers/{id}': 'Admin only.',
    'GET /api/teachers/{id}': 'Admin and teacher roles.'
  },
  roleNotesByPrefix: {
    '/api/teachers': 'Admin manages teacher records; teacher access is read-only.'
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
        specialization: { type: 'string' },
        phone: { type: 'string' }
      }
    },
    TeacherUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        teacher_code: { type: 'string' },
        specialization: { type: 'string' },
        phone: { type: 'string' }
      }
    }
  },
  requestExamples: {
    TeacherCreateRequest: { user_id: '11111111-1111-4111-8111-111111111111', teacher_code: 'TCH-2001', specialization: 'Science', phone: '+1-555-3030' },
    TeacherUpdateRequest: { specialization: 'Integrated Science', phone: '+1-555-3031' }
  }
};
