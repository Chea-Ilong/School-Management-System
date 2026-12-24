import { genericId, dateTimeField, STAFF, SCHOOL, TEACHER } from '../../shared/docs/schemaFields.js';

export const examples = {
  Material: {
    id: '62626262-6262-4262-8262-626262626262',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Chapter 1 Notes',
    description: 'Reading material for next class.',
    resource_url: 'https://example.com/materials/chapter-1',
    files: [
      {
        id: '61616161-6161-4161-8161-616161616161',
        original_name: 'chapter-1.pdf',
        storage_path: 'materials/chapter-1.pdf',
        signed_url: 'https://project.supabase.co/storage/v1/object/sign/class-materials/materials/chapter-1.pdf?token=...'
      }
    ]
  }
};

export default {
  examples,
  tagDescriptions: {
    Materials: 'Learning material metadata and file uploads.'
  },
  operations: {
    'GET /api/materials': {
      summary: 'List learning materials',
      roles: SCHOOL,
      scope: 'Teachers see materials for the class subjects they teach; students those of their enrolled classes.',
      list: 'adminPaged',
      filters: ['class_subject_id', 'created_by'],
      returns: 'Material'
    },
    'POST /api/materials': {
      summary: 'Publish a learning material',
      notes: 'Send JSON, or `multipart/form-data` to attach up to 5 files under the repeated field `files`. The default size limit is 10 MB per file.',
      roles: TEACHER,
      scope: 'Only for a class subject they teach.',
      body: 'MaterialCreateRequest',
      multipart: 'MaterialCreateMultipartRequest',
      returns: 'Material'
    },
    'GET /api/materials/{id}': {
      summary: 'Get a learning material',
      roles: SCHOOL,
      scope: 'Teachers are limited to class subjects they teach; students to their enrolled classes.',
      returns: 'Material'
    },
    'DELETE /api/materials/{id}': {
      summary: 'Delete a learning material',
      notes: 'Returns the deleted row. Its stored files are deleted too.',
      roles: STAFF,
      scope: 'Teachers are limited to class subjects they teach.',
      returns: 'Material'
    }
  },
  schemas: {
    Material: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        resource_url: { type: 'string', nullable: true },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField,
        files: {
          type: 'array',
          items: { $ref: '#/components/schemas/UploadedFile' }
        }
      }
    },
    MaterialCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', maxLength: 1000 },
        resource_url: { type: 'string', maxLength: 1000 }
      }
    },
    MaterialCreateMultipartRequest: {
      allOf: [
        { $ref: '#/components/schemas/MaterialCreateRequest' },
        {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              description:
                'Up to 5 binary file parts, all under the repeated field name `files` (e.g. `curl -F "files=@chapter-1.pdf"`). Filenames sent as text are ignored and the material is created with no attachments.',
              items: { type: 'string', format: 'binary' }
            }
          }
        }
      ]
    }
  },
  requestExamples: {
    MaterialCreateRequest: {
      class_subject_id: '66666666-6666-4666-8666-666666666666',
      title: 'Chapter 1 Notes',
      description: 'Reading material for next class.',
      resource_url: 'https://example.com/materials/chapter-1'
    },
    // `files` is intentionally absent: it carries binary file parts, which cannot be
    // represented in a JSON example. Attach files through the schema's file pickers.
    MaterialCreateMultipartRequest: {
      class_subject_id: '66666666-6666-4666-8666-666666666666',
      title: 'Chapter 1 Notes',
      description: 'Reading material for next class.'
    }
  }
};
