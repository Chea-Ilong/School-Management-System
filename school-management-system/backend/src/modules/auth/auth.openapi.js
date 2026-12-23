import { examples as userExamples } from '../users/user.openapi.js';

export default {
  tagDescriptions: {
    Auth: 'Login, logout, current user, and profile endpoints.'
  },
  resourceSchemas: {
    auth: 'AuthSession'
  },
  requestSchemas: {
    'POST /api/auth/login': 'LoginRequest'
  },
  responseSchemas: {
    'POST /api/auth/login': 'AuthSession',
    'POST /api/auth/logout': 'MessageResponse',
    'GET /api/auth/me': 'User'
  },
  roleNotesByPrefix: {
    '/api/auth/login': 'Public: no bearer token required.'
  },
  schemas: {
    AuthSession: {
      type: 'object',
      properties: {
        token: { type: 'string' },
        user: { $ref: '#/components/schemas/User' }
      }
    },
    LoginRequest: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: { type: 'string', format: 'email' },
        password: { type: 'string', format: 'password', minLength: 6 }
      }
    }
  },
  requestExamples: {
    LoginRequest: { email: 'admin@school.local', password: 'Admin123!' }
  },
  responseExamples: {
    'POST /api/auth/login': { token: 'eyJhbGciOi...sample', user: userExamples.User }
  }
};
