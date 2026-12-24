import { genericId, dateTimeField, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/classes': {
      summary: 'List classes',
      roles: SCHOOL,
      scope: 'Teachers see the classes they teach; students the classes they are enrolled in.',
      list: 'adminPaged',
      filters: ['grade_level', 'section', 'academic_year', 'homeroom_teacher_id'],
      returns: 'Class'
    },
    'POST /api/classes': {
      summary: 'Create a class',
      notes: 'A homeroom teacher gets no access from this field; that comes from class subjects.',
      roles: ADMIN,
      body: 'ClassCreateRequest',
      returns: 'Class'
    },
    'GET /api/classes/{id}': {
      summary: 'Get a class',
      roles: SCHOOL,
      scope: 'Teachers see the classes they teach; students the classes they are enrolled in.',
      returns: 'Class'
    },
    'PUT /api/classes/{id}': {
      summary: 'Update a class',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'ClassUpdateRequest',
      returns: 'Class'
    },
    'DELETE /api/classes/{id}': {
      summary: 'Delete a class',
      notes: 'Returns the deleted row. Also deletes its class subjects, enrollments, attendance and report cards.',
      roles: ADMIN,
      returns: 'Class'
    }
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
        grade_level: { type: 'string', maxLength: 50 },
        section: { type: 'string', maxLength: 50 },
        academic_year: { type: 'string' },
        homeroom_teacher_id: { ...genericId, nullable: true }
      }
    },
    ClassUpdateRequest: {
      type: 'object',
      properties: {
        class_name: { type: 'string' },
        grade_level: { type: 'string', maxLength: 50 },
        section: { type: 'string', maxLength: 50 },
        academic_year: { type: 'string' },
        homeroom_teacher_id: { ...genericId, nullable: true }
      }
    }
  },
  requestExamples: {
    ClassCreateRequest: { class_name: 'Grade 8 - A', grade_level: '8', academic_year: '2026-2027' },
    ClassUpdateRequest: { class_name: 'Grade 8 - B', grade_level: '8', academic_year: '2026-2027' }
  }
};
