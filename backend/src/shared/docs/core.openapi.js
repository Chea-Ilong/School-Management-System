// Contracts that belong to no single feature: health, the spec itself, the response
// envelope, and uploaded files (shared by materials and submissions).
import { genericId, dateTimeField } from './schemaFields.js';

export default {
  tagDescriptions: {
    Health: 'Liveness check.',
    'Openapi.json': 'This document.'
  },
  examples: {
    HealthStatus: { status: 'ok' }
  },
  operations: {
    'GET /api/health': {
      summary: 'Check that the API is running',
      notes: 'Does not touch the database, so it answers `ok` even when Supabase is unreachable.',
      isPublic: true,
      returns: 'HealthStatus'
    },
    'GET /api/openapi.json': {
      summary: 'Get this OpenAPI document',
      notes: 'Returned as the bare document, without the usual response envelope.',
      isPublic: true,
      raw: true
    }
  },
  schemas: {
    ApiSuccess: {
      type: 'object',
      required: ['success', 'data'],
      properties: {
        success: { type: 'boolean', enum: [true] },
        message: { type: 'string' },
        data: {}
      }
    },
    ApiError: {
      type: 'object',
      required: ['success', 'message'],
      properties: {
        success: { type: 'boolean', enum: [false] },
        message: { type: 'string' },
        data: {
          nullable: true,
          description: 'Validation failures: `[{ field, message }]`. Usually absent otherwise.'
        },
        stack: { type: 'string', description: 'Only when `NODE_ENV` is explicitly `development` or `test`.' }
      }
    },
    PageMeta: {
      type: 'object',
      required: ['page', 'limit', 'total', 'totalPages'],
      properties: {
        page: { type: 'integer', example: 1 },
        limit: { type: 'integer', example: 20 },
        total: { type: 'integer', example: 120 },
        totalPages: { type: 'integer', example: 6 }
      }
    },
    HealthStatus: {
      type: 'object',
      properties: {
        status: { type: 'string', example: 'ok' }
      }
    },
    UploadedFile: {
      type: 'object',
      properties: {
        id: genericId,
        entity_type: { type: 'string', enum: ['material', 'submission'] },
        entity_id: genericId,
        bucket_name: { type: 'string' },
        storage_path: { type: 'string', description: 'Internal storage key. Download through `signed_url`.' },
        original_name: { type: 'string' },
        mime_type: { type: 'string', nullable: true },
        file_size: { type: 'integer', format: 'int64', nullable: true },
        uploaded_by_user_id: { ...genericId, nullable: true },
        created_at: dateTimeField,
        signed_url: {
          type: 'string',
          nullable: true,
          description: 'Download URL valid for one hour, generated per response. Null when signing fails.'
        }
      }
    }
  }
};
