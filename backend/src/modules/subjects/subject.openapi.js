import { genericId, dateTimeField, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/subjects': {
      summary: 'List subjects',
      roles: SCHOOL,
      list: 'paged',
      filters: ['subject_name', 'subject_code'],
      returns: 'Subject'
    },
    'POST /api/subjects': {
      summary: 'Create a subject',
      roles: ADMIN,
      body: 'SubjectCreateRequest',
      returns: 'Subject',
      conflict: 'The subject code is already in use'
    },
    'GET /api/subjects/{id}': {
      summary: 'Get a subject',
      roles: SCHOOL,
      returns: 'Subject'
    },
    'PUT /api/subjects/{id}': {
      summary: 'Update a subject',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'SubjectUpdateRequest',
      returns: 'Subject',
      conflict: 'The subject code is already in use'
    },
    'DELETE /api/subjects/{id}': {
      summary: 'Delete a subject',
      notes: 'Returns the deleted row. Also deletes the subject from every class, with all coursework under it.',
      roles: ADMIN,
      returns: 'Subject'
    }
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
  }
};
