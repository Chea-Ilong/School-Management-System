import { genericId, dateTimeField, STAFF, SCHOOL, TEACHER } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/assignments': {
      summary: 'List assignments',
      roles: SCHOOL,
      scope: 'Teachers see assignments for the class subjects they teach; students those of their enrolled classes.',
      list: 'adminPaged',
      filters: ['class_subject_id', 'created_by'],
      returns: 'Assignment'
    },
    'POST /api/assignments': {
      summary: 'Create an assignment',
      notes: 'Notifies the students in the class and their parents.',
      roles: TEACHER,
      scope: 'Only for a class subject they teach.',
      body: 'AssignmentCreateRequest',
      returns: 'Assignment'
    },
    'GET /api/assignments/{id}': {
      summary: 'Get an assignment',
      roles: SCHOOL,
      scope: 'Teachers are limited to class subjects they teach; students to their enrolled classes.',
      returns: 'Assignment'
    },
    'PUT /api/assignments/{id}': {
      summary: 'Update an assignment',
      notes: 'Send only the fields to change.',
      roles: STAFF,
      scope: 'Teachers are limited to class subjects they teach, including the one they move it to.',
      body: 'AssignmentUpdateRequest',
      returns: 'Assignment'
    },
    'DELETE /api/assignments/{id}': {
      summary: 'Delete an assignment',
      notes: 'Returns the deleted row. Also deletes its submissions and grades.',
      roles: STAFF,
      scope: 'Teachers are limited to class subjects they teach.',
      returns: 'Assignment'
    }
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
        description: { type: 'string', maxLength: 1000 },
        due_date: { ...dateTimeField, nullable: true }
      }
    },
    AssignmentUpdateRequest: {
      type: 'object',
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', maxLength: 1000 },
        due_date: { ...dateTimeField, nullable: true }
      }
    }
  },
  requestExamples: {
    AssignmentCreateRequest: { class_subject_id: '66666666-6666-4666-8666-666666666666', title: 'Chapter Summary', description: 'Submit one page summary' },
    AssignmentUpdateRequest: { title: 'Chapter 1 Summary', due_date: '2026-04-10T23:59:59.000Z' }
  }
};
