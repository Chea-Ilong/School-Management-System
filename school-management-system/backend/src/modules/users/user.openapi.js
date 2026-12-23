import { genericId, dateTimeField, roleEnum } from '../../shared/docs/schemaFields.js';

export const examples = {
  User: {
    id: '11111111-1111-4111-8111-111111111111',
    full_name: 'Alex Carter',
    email: 'alex.carter@school.local',
    role: 'teacher'
  }
};

export default {
  examples,
  tagDescriptions: {
    Users: 'Admin-managed application users.'
  },
  resourceSchemas: {
    users: 'User'
  },
  requestSchemas: {
    'POST /api/users': 'UserCreateRequest',
    'PUT /api/users/{id}': 'UserUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/users': 'Admin only.'
  },
  schemas: {
    User: {
      type: 'object',
      properties: {
        id: genericId,
        auth_user_id: genericId,
        full_name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        role: { type: 'string', enum: roleEnum },
        created_at: dateTimeField
      }
    },
    UserCreateRequest: {
      type: 'object',
      required: ['full_name', 'email', 'password', 'role'],
      properties: {
        full_name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 8 },
        role: { type: 'string', enum: roleEnum }
      }
    },
    UserUpdateRequest: {
      type: 'object',
      properties: {
        auth_user_id: genericId,
        full_name: { type: 'string' },
        email: { type: 'string', format: 'email' },
        password: { type: 'string', minLength: 8 },
        role: { type: 'string', enum: roleEnum }
      }
    }
  },
  requestExamples: {
    UserCreateRequest: { full_name: 'Mia Hayes', email: 'mia.hayes@school.local', password: 'SecurePass123', role: 'teacher' },
    UserUpdateRequest: { full_name: 'Mia Hayes', role: 'teacher' }
  },
  responseExamples: {
    'POST /api/users': examples.User
  }
};
