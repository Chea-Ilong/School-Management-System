import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Grade: {
    id: '59595959-5959-4959-8959-595959595959',
    assignment_id: '55555555-5555-4555-8555-555555555555',
    student_id: '22222222-2222-4222-8222-222222222222',
    score: 92,
    feedback: 'Clear work and correct final answers.'
  }
};

export default {
  examples,
  tagDescriptions: {
    Grades: 'Grade creation, updates, and scoped grade retrieval.'
  },
  resourceSchemas: {
    grades: 'Grade'
  },
  requestSchemas: {
    'POST /api/grades': 'GradeCreateRequest',
    'PUT /api/grades/{id}': 'GradeUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/grades': 'Admin and teacher roles; creation is teacher-only.'
  },
  schemas: {
    Grade: {
      type: 'object',
      properties: {
        id: genericId,
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', format: 'float' },
        feedback: { type: 'string', nullable: true },
        graded_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    GradeCreateRequest: {
      type: 'object',
      required: ['assignment_id', 'student_id', 'score'],
      properties: {
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', minimum: 0, maximum: 100 },
        feedback: { type: 'string' },
        graded_by: genericId
      }
    },
    GradeUpdateRequest: {
      type: 'object',
      properties: {
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', minimum: 0, maximum: 100 },
        feedback: { type: 'string' },
        graded_by: genericId
      }
    }
  },
  requestExamples: {
    GradeCreateRequest: { assignment_id: '55555555-5555-4555-8555-555555555555', student_id: '22222222-2222-4222-8222-222222222222', score: 92, feedback: 'Clear work.' },
    GradeUpdateRequest: { score: 95, feedback: 'Updated after review.' }
  },
  responseExamples: {
    'POST /api/grades': examples.Grade
  }
};
