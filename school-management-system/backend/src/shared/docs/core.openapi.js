// Contracts that belong to no single feature: health, the spec itself, the response
// envelope, and uploaded files (shared by materials and submissions).
import { genericId, dateTimeField } from './schemaFields.js';

const paginationMeta = {
  type: 'object',
  properties: {
    page: { type: 'integer', example: 1 },
    limit: { type: 'integer', example: 20 },
    total: { type: 'integer', example: 120 },
    nextCursor: { type: 'string', nullable: true }
  }
};

export const examples = {
  UploadedFile: {
    id: '61616161-6161-4161-8161-616161616161',
    entity_type: 'material',
    entity_id: '62626262-6262-4262-8262-626262626262',
    bucket_name: 'class-materials',
    storage_path: 'materials/chapter-1.pdf',
    original_name: 'chapter-1.pdf',
    mime_type: 'application/pdf',
    file_size: 245760,
    signed_url: 'https://project.supabase.co/storage/v1/object/sign/class-materials/materials/chapter-1.pdf?token=...'
  }
};

export default {
  examples,
  responseSchemas: {
    'GET /api/health': 'HealthStatus',
    'GET /api/openapi.json': 'OpenApiDocument'
  },
  roleNotesByPrefix: {
    '/api/health': 'Public: no bearer token required.',
    '/api/openapi.json': 'Public: no bearer token required.'
  },
  schemas: {
    ApiSuccessBase: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        message: { type: 'string' },
        meta: paginationMeta
      },
      required: ['success']
    },
    ApiError: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: false },
        message: { type: 'string', example: 'Validation failed' },
        errors: {
          type: 'array',
          items: { type: 'object', additionalProperties: true }
        }
      },
      required: ['success', 'message']
    },
    GenericRecord: {
      type: 'object',
      additionalProperties: true
    },
    MessageResponse: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'Operation completed successfully' }
      }
    },
    OpenApiDocument: {
      type: 'object',
      additionalProperties: true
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
        storage_path: { type: 'string' },
        original_name: { type: 'string' },
        mime_type: { type: 'string', nullable: true },
        file_size: { type: 'integer', format: 'int64', nullable: true },
        uploaded_by_user_id: { ...genericId, nullable: true },
        created_at: dateTimeField,
        signed_url: {
          type: 'string',
          nullable: true,
          description: 'Short-lived (1 hour) download URL generated per response; null when signing fails.'
        }
      }
    }
  },
  responseExamples: {
    'GET /api/health': { status: 'ok' }
  }
};
