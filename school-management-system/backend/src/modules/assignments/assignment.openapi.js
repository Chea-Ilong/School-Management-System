import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Assignment: {
    id: '55555555-5555-4555-8555-555555555555',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    title: 'Algebra Worksheet 1',
    due_date: '2026-04-10T23:59:59.000Z'
  }
};

export default {
  examples,
  tagDescriptions: {
    Assignments: 'Teacher-created assignments and student-visible assignment lists.'
  },
  resourceSchemas: {
    assignments: 'Assignment'
  },
  requestSchemas: {
    'POST /api/assignments': 'AssignmentCreateRequest',
    'PUT /api/assignments/{id}': 'AssignmentUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/assignments': 'Admin, teacher, and student roles; creation is teacher-only.'
  },
  schemas: {
    Assignment: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        due_date: { ...dateTimeField, nullable: true },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    AssignmentCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        due_date: dateTimeField,
        created_by: genericId
      }
    },
    AssignmentUpdateRequest: {
      type: 'object',
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        due_date: dateTimeField,
        created_by: genericId
      }
    }
  },
  requestExamples: {
    AssignmentCreateRequest: { class_subject_id: '66666666-6666-4666-8666-666666666666', title: 'Chapter Summary', description: 'Submit one page summary' },
    AssignmentUpdateRequest: { title: 'Chapter 1 Summary', due_date: '2026-04-10T23:59:59.000Z' }
  },
  responseExamples: {
    'POST /api/assignments': examples.Assignment
  }
};
