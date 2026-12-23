import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Class: {
    id: '44444444-4444-4444-8444-444444444444',
    class_name: 'Grade 8 - A',
    grade_level: '8',
    academic_year: '2026-2027'
  }
};

export default {
  examples,
  tagDescriptions: {
    Classes: 'Class records and class metadata.'
  },
  resourceSchemas: {
    classes: 'Class'
  },
  requestSchemas: {
    'POST /api/classes': 'ClassCreateRequest',
    'PUT /api/classes/{id}': 'ClassUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/classes': 'Admin, teacher, and student roles; writes are admin-only.'
  },
  schemas: {
    Class: {
      type: 'object',
      properties: {
        id: genericId,
        class_name: { type: 'string' },
        grade_level: { type: 'string', nullable: true },
        section: { type: 'string', nullable: true },
        academic_year: { type: 'string' },
        homeroom_teacher_id: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    ClassCreateRequest: {
      type: 'object',
      required: ['class_name', 'academic_year'],
      properties: {
        class_name: { type: 'string' },
        grade_level: { type: 'string' },
        section: { type: 'string' },
        academic_year: { type: 'string' },
        homeroom_teacher_id: genericId
      }
    },
    ClassUpdateRequest: {
      type: 'object',
      properties: {
        class_name: { type: 'string' },
        grade_level: { type: 'string' },
        section: { type: 'string' },
        academic_year: { type: 'string' },
        homeroom_teacher_id: genericId
      }
    }
  },
  requestExamples: {
    ClassCreateRequest: { class_name: 'Grade 8 - A', grade_level: '8', academic_year: '2026-2027' },
    ClassUpdateRequest: { class_name: 'Grade 8 - B', grade_level: '8', academic_year: '2026-2027' }
  },
  responseExamples: {
    'POST /api/classes': examples.Class
  }
};
