import { EVERYONE } from '../../shared/docs/schemaFields.js';
import { examples as studentExamples } from '../students/student.openapi.js';
import { examples as userExamples } from '../users/user.openapi.js';

const student = studentExamples.Student;

export default {
  examples: {
    AuthSession: { token: 'eyJhbGciOi...', appUser: userExamples.User },
    CurrentUser: {
      authUser: { id: '11111111-1111-4111-8111-111111111111', email: 'student@school.local' },
      appUser: { ...userExamples.User, id: student.user_id, full_name: 'Sam Lee', email: 'student@school.local', role: 'student' },
      profile: student
    }
  },
  tagDescriptions: {
    Auth: 'Login, logout, current user, and profile endpoints.'
  },
  operations: {
    'POST /api/auth/login': {
      summary: 'Log in',
      notes: 'Send the returned `token` as a bearer token on every other request.',
      isPublic: true,
      body: 'LoginRequest',
      status: 200,
      returns: 'AuthSession',
      errors: {
        401: { $ref: '#/components/responses/Unauthorized' },
        403: { description: 'The login is valid but has no row in `public.users`', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiError' } } } }
      }
    },
    'POST /api/auth/logout': {
      summary: 'Log out',
      notes: 'Does nothing on the server: the client drops its token, which stays valid until it expires.',
      isPublic: true,
      status: 200,
      returns: null
    },
    'GET /api/auth/me': {
      summary: 'Get the signed-in user',
      roles: EVERYONE,
      returns: 'CurrentUser'
    },
    'PUT /api/auth/profile': {
      summary: 'Change your own name',
      notes: 'Only the name can be changed here. An admin changes email, role and password through `PUT /api/users/{id}`.',
      roles: EVERYONE,
      body: 'ProfileUpdateRequest',
      returns: 'User'
    }
  },
  schemas: {
    CurrentUser: {
      type: 'object',
      properties: {
        authUser: { type: 'object', additionalProperties: true, description: 'The Supabase Auth user.' },
        appUser: { $ref: '#/components/schemas/User' },
        profile: {
          nullable: true,
          description: 'The student or teacher profile. Null for admins and parents.',
          oneOf: [{ $ref: '#/components/schemas/Student' }, { $ref: '#/components/schemas/Teacher' }]
        }
      }
    },
    ProfileUpdateRequest: {
      type: 'object',
      required: ['full_name'],
      properties: {
        full_name: { type: 'string', minLength: 1 }
      }
    },
    AuthSession: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        appUser: { $ref: '#/components/schemas/User' }
      }
    },
    LoginRequest: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', format: 'password' }
      }
    }
  },
  requestExamples: {
    LoginRequest: { email: 'admin@school.local', password: 'Admin123!' },
    ProfileUpdateRequest: { full_name: 'Alex Carter' }
  }
};
