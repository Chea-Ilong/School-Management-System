import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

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
  resourceSchemas: {
    materials: 'Material'
  },
  requestSchemas: {
    'POST /api/materials': 'MaterialCreateRequest'
  },
  multipartRequestSchemas: {
    'POST /api/materials': 'MaterialCreateMultipartRequest'
  },
  roleNotesByPrefix: {
    '/api/materials': 'Admin, teacher, and student roles; creation is teacher-only.'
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
        description: { type: 'string' },
        resource_url: { type: 'string' },
        created_by: genericId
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
  },
  responseExamples: {
    'POST /api/materials': examples.Material
  }
};
