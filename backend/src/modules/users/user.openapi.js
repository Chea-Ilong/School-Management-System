import { genericId, dateTimeField, roleEnum, ADMIN } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/users': {
      summary: 'List users',
      roles: ADMIN,
      list: 'paged',
      filters: ['role', 'email'],
      returns: 'User'
    },
    'POST /api/users': {
      summary: 'Create a user',
      notes: 'Creates the Supabase Auth login and the application user together. Teachers, students and parents also need their own profile.',
      roles: ADMIN,
      body: 'UserCreateRequest',
      returns: 'User',
      conflict: 'The email is already in use'
    },
    'GET /api/users/{id}': {
      summary: 'Get a user',
      roles: ADMIN,
      returns: 'User'
    },
    'PUT /api/users/{id}': {
      summary: 'Update a user',
      notes: 'Send only the fields to change. Name, email, role and password are also updated on the Supabase Auth login. A role change can take up to a minute to apply.',
      roles: ADMIN,
      body: 'UserUpdateRequest',
      returns: 'User',
      conflict: 'The email is already in use'
    },
    'DELETE /api/users/{id}': {
      summary: 'Delete a user',
      notes: 'Returns the deleted row. Also deletes the Supabase Auth login and the linked profile. If the login could not be removed, `message` says so.',
      roles: ADMIN,
      returns: 'User'
    }
  },
  schemas: {
    UserSummary: {
      type: 'object',
      properties: {
        id: genericId,
        full_name: { type: 'string' },
        role: { type: 'string', enum: roleEnum }
      }
    },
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
  }
};
