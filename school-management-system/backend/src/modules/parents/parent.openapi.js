import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';
import { examples as studentExamples } from '../students/student.openapi.js';

export default {
  tagDescriptions: {
    Parents: 'Parent profiles and parent-child portal data.'
  },
  resourceSchemas: {
    parents: 'Parent'
  },
  requestSchemas: {
    'POST /api/parents': 'ParentCreateRequest'
  },
  responseSchemas: {
    'GET /api/parents/{parentId}/students': 'Student'
  },
  roleNotesByOperation: {
    'GET /api/parents/{parentId}/students': 'Admin only: the students linked to the named parent.'
  },
  roleNotesByPrefix: {
    '/api/parents/students': 'Parent and admin roles. Parent responses are scoped to linked students.',
    '/api/parents': 'Admin routes for parent profile management, plus parent/admin child portal routes.'
  },
  schemas: {
    Parent: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        phone: { type: 'string', nullable: true },
        address: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    ParentCreateRequest: {
      type: 'object',
      required: ['user_id'],
      properties: {
        user_id: genericId,
        phone: { type: 'string' },
        address: { type: 'string' }
      }
    }
  },
  requestExamples: {
    ParentCreateRequest: { user_id: '99999999-9999-4999-8999-999999999999', phone: '+1-555-4040' }
  },
  responseExamples: {
    'GET /api/parents/{parentId}/students': [{ ...studentExamples.Student, relationship_type: 'guardian' }]
  }
};
