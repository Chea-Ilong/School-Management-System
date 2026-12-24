import { genericId, dateTimeField, SCHOOL, STUDENT } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/submissions': {
      summary: 'List assignment submissions',
      roles: SCHOOL,
      scope: 'Teachers see submissions for the class subjects they teach; students their own.',
      list: 'adminPaged',
      filters: ['assignment_id', 'student_id', 'status'],
      returns: 'Submission'
    },
    'POST /api/submissions': {
      summary: 'Submit or resubmit an assignment',
      notes:
        'Needs `submission_text`, `submission_url` or a file. Submitting again replaces the text and link and adds the new files to the old ones. Send JSON, or `multipart/form-data` to attach up to 5 files under the repeated field `files`. The default size limit is 10 MB per file.',
      roles: STUDENT,
      scope: 'Only for an assignment in a class they are enrolled in.',
      body: 'SubmissionCreateRequest',
      multipart: 'SubmissionCreateMultipartRequest',
      status: { 201: 'First submission', 200: 'Existing submission updated' },
      returns: 'Submission'
    },
    'GET /api/submissions/{id}': {
      summary: 'Get a submission',
      roles: SCHOOL,
      scope: 'Teachers are limited to class subjects they teach; students to their own submissions.',
      returns: 'Submission'
    }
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
        submission_text: { type: 'string', maxLength: 5000 },
        submission_url: { type: 'string', maxLength: 1000 }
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
  }
};
