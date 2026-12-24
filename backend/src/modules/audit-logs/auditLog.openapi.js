import { ADMIN, dateTimeField, genericId, roleEnum } from '../../shared/docs/schemaFields.js';

const dateFilter = (name, description) => ({
  name,
  in: 'query',
  required: false,
  schema: { type: 'string', format: 'date-time' },
  description
});

export default {
  examples: {
    AuditLog: {
      id: '85858585-8585-4585-8585-858585858585',
      actor_user_id: '11111111-1111-4111-8111-111111111111',
      actor_role: 'admin',
      action: 'PUT',
      resource: 'students',
      resource_id: '22222222-2222-4222-8222-222222222222',
      path: '/api/students/22222222-2222-4222-8222-222222222222',
      status_code: 200,
      success: true,
      ip_address: '127.0.0.1',
      user_agent: 'Mozilla/5.0',
      metadata: { duration_ms: 42, params: {}, query: {}, body: { phone: '+1-555-2000' } },
      created_at: '2026-03-31T10:00:00.000Z'
    }
  },
  tagDescriptions: {
    'Audit Logs': 'A record of every request that changes data. Written by the server, never through the API.'
  },
  operations: {
    'GET /api/audit-logs': {
      summary: 'List audit log entries',
      notes: 'Newest first.',
      roles: ADMIN,
      list: 'rows',
      filters: ['actor_user_id', 'actor_role', 'action', 'resource', 'success'],
      query: [
        dateFilter('start_date', 'Only entries at or after this time.'),
        dateFilter('end_date', 'Only entries at or before this time.')
      ],
      returns: 'AuditLog'
    }
  },
  schemas: {
    AuditLog: {
      type: 'object',
      properties: {
        id: genericId,
        actor_user_id: { ...genericId, nullable: true, description: 'Null when the request was not signed in.' },
        actor_role: { type: 'string', enum: roleEnum, nullable: true },
        action: { type: 'string', enum: ['POST', 'PUT', 'PATCH', 'DELETE'] },
        resource: { type: 'string', description: 'First path segment after `/api`.' },
        resource_id: { type: 'string', nullable: true },
        path: { type: 'string' },
        status_code: { type: 'integer' },
        success: { type: 'boolean' },
        ip_address: { type: 'string', nullable: true },
        user_agent: { type: 'string', nullable: true },
        metadata: {
          type: 'object',
          additionalProperties: true,
          description: 'Duration, params, query and body. Passwords and tokens are replaced with `[REDACTED]`.'
        },
        created_at: dateTimeField
      }
    }
  }
};
