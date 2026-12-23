import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Subject: {
    id: '45454545-4545-4545-8545-454545454545',
    subject_name: 'Science',
    subject_code: 'SCI-8'
  }
};

export default {
  examples,
  tagDescriptions: {
    Subjects: 'Subject records.'
  },
  resourceSchemas: {
    subjects: 'Subject'
  },
  requestSchemas: {
    'POST /api/subjects': 'SubjectCreateRequest',
    'PUT /api/subjects/{id}': 'SubjectUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/subjects': 'Admin, teacher, and student roles; writes are admin-only.'
  },
  schemas: {
    Subject: {
      type: 'object',
      properties: {
        id: genericId,
        subject_name: { type: 'string' },
        subject_code: { type: 'string' },
        created_at: dateTimeField
      }
    },
    SubjectCreateRequest: {
      type: 'object',
      required: ['subject_name', 'subject_code'],
      properties: {
        subject_name: { type: 'string' },
        subject_code: { type: 'string' }
      }
    },
    SubjectUpdateRequest: {
      type: 'object',
      properties: {
        subject_name: { type: 'string' },
        subject_code: { type: 'string' }
      }
    }
  },
  requestExamples: {
    SubjectCreateRequest: { subject_name: 'Science', subject_code: 'SCI-8' },
    SubjectUpdateRequest: { subject_name: 'Integrated Science', subject_code: 'SCI-8' }
  },
  responseExamples: {
    'POST /api/subjects': examples.Subject
  }
};
