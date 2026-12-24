import { genericId, dateTimeField, STAFF, TEACHER } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/grades': {
      summary: 'List grades',
      notes: 'Students read their grades at `GET /api/students/{id}/grades`.',
      roles: STAFF,
      scope: 'Teachers see grades for the class subjects they teach.',
      list: 'adminPaged',
      filters: ['assignment_id', 'student_id', 'graded_by'],
      returns: 'Grade'
    },
    'POST /api/grades': {
      summary: 'Grade a student',
      notes: 'Works without a submission. Notifies the student and their parents.',
      roles: TEACHER,
      scope: 'Only for an assignment in a class subject they teach, and a student enrolled in the class.',
      body: 'GradeCreateRequest',
      returns: 'Grade',
      conflict: 'The student already has a grade for this assignment'
    },
    'PUT /api/grades/{id}': {
      summary: 'Update a grade',
      notes: 'Send only the fields to change.',
      roles: STAFF,
      scope: 'Teachers are limited to class subjects they teach.',
      body: 'GradeUpdateRequest',
      returns: 'Grade',
      conflict: 'The student already has a grade for this assignment'
    }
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
        created_at: dateTimeField,
        assignments: {
          type: 'object',
          nullable: true,
          description: 'Only when reading the grades of one student.',
          properties: { title: { type: 'string' } }
        }
      }
    },
    GradeCreateRequest: {
      type: 'object',
      required: ['assignment_id', 'student_id', 'score'],
      properties: {
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', minimum: 0, maximum: 100 },
        feedback: { type: 'string', maxLength: 1000 }
      }
    },
    GradeUpdateRequest: {
      type: 'object',
      properties: {
        assignment_id: genericId,
        student_id: genericId,
        score: { type: 'number', minimum: 0, maximum: 100 },
        feedback: { type: 'string', maxLength: 1000 }
      }
    }
  },
  requestExamples: {
    GradeCreateRequest: { assignment_id: '55555555-5555-4555-8555-555555555555', student_id: '22222222-2222-4222-8222-222222222222', score: 92, feedback: 'Clear work.' },
    GradeUpdateRequest: { score: 95, feedback: 'Updated after review.' }
  }
};
