import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Submission: {
    id: '63636363-6363-4363-8363-636363636363',
    assignment_id: '55555555-5555-4555-8555-555555555555',
    student_id: '22222222-2222-4222-8222-222222222222',
    submission_text: 'My completed chapter summary is attached.',
    status: 'submitted',
    submitted_at: '2026-04-09T09:30:00.000Z',
    files: [
      {
        id: '64646464-6464-4464-8464-646464646464',
        original_name: 'chapter-summary.pdf',
        storage_path: 'submissions/chapter-summary.pdf',
        signed_url: 'https://project.supabase.co/storage/v1/object/sign/school-submissions/submissions/chapter-summary.pdf?token=...'
      }
    ]
  }
};

export default {
  examples,
  tagDescriptions: {
    Submissions: 'Student assignment submissions and file uploads.'
  },
  resourceSchemas: {
    submissions: 'Submission'
  },
  requestSchemas: {
    'POST /api/submissions': 'SubmissionCreateRequest'
  },
  multipartRequestSchemas: {
    'POST /api/submissions': 'SubmissionCreateMultipartRequest'
  },
  roleNotesByPrefix: {
    '/api/submissions': 'Admin, teacher, and student roles; creation is student-only.'
  },
  schemas: {
    Submission: {
      type: 'object',
      properties: {
        id: genericId,
        assignment_id: genericId,
        student_id: genericId,
        submission_text: { type: 'string', nullable: true },
        submission_url: { type: 'string', nullable: true },
        status: { type: 'string', enum: ['submitted', 'returned'] },
        submitted_at: dateTimeField,
        files: {
          type: 'array',
          items: { $ref: '#/components/schemas/UploadedFile' }
        }
      }
    },
    SubmissionCreateRequest: {
      type: 'object',
      required: ['assignment_id'],
      properties: {
        assignment_id: genericId,
        submission_text: { type: 'string' },
        submission_url: { type: 'string' }
      }
    },
    SubmissionCreateMultipartRequest: {
      allOf: [
        { $ref: '#/components/schemas/SubmissionCreateRequest' },
        {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              description:
                'Up to 5 binary file parts, all under the repeated field name `files` (e.g. `curl -F "files=@chapter-summary.pdf"`). Filenames sent as text are ignored and the submission is created with no attachments.',
              items: { type: 'string', format: 'binary' }
            }
          }
        }
      ]
    }
  },
  requestExamples: {
    SubmissionCreateRequest: {
      assignment_id: '55555555-5555-4555-8555-555555555555',
      submission_text: 'My completed chapter summary is attached.'
    },
    SubmissionCreateMultipartRequest: {
      assignment_id: '55555555-5555-4555-8555-555555555555',
      submission_text: 'My completed chapter summary is attached.'
    }
  },
  responseExamples: {
    'POST /api/submissions': examples.Submission
  }
};
