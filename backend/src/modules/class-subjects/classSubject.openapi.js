import { genericId, dateTimeField, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

export const examples = {
  ClassSubject: {
    id: '66666666-6666-4666-8666-666666666666',
    class_id: '44444444-4444-4444-8444-444444444444',
    subject_id: '45454545-4545-4545-8545-454545454545',
    teacher_id: '56565656-5656-4656-8656-565656565656'
  }
};

export default {
  examples,
  tagDescriptions: {
    'Class Subjects': 'Class, subject, and teacher assignments.'
  },
  operations: {
    'GET /api/class-subjects': {
      summary: 'List class subjects',
      roles: SCHOOL,
      scope: 'Teachers see their own assignments; students those of their enrolled classes.',
      list: 'adminPaged',
      filters: ['class_id', 'subject_id', 'teacher_id'],
      returns: 'ClassSubject'
    },
    'POST /api/class-subjects': {
      summary: 'Create a class subject',
      notes: 'Assigns one teacher to teach a subject in a class. This is what gives a teacher access to that class.',
      roles: ADMIN,
      body: 'ClassSubjectCreateRequest',
      returns: 'ClassSubject',
      conflict: 'The class already has this subject'
    },
    'GET /api/class-subjects/{id}': {
      summary: 'Get a class subject',
      roles: SCHOOL,
      scope: 'Teachers see their own assignments; students those of their enrolled classes.',
      returns: 'ClassSubject'
    },
    'PUT /api/class-subjects/{id}': {
      summary: 'Update a class subject',
      notes: 'Send only the fields to change. Changing the teacher moves access to all of its coursework at once.',
      roles: ADMIN,
      body: 'ClassSubjectUpdateRequest',
      returns: 'ClassSubject',
      conflict: 'The class already has this subject'
    },
    'DELETE /api/class-subjects/{id}': {
      summary: 'Delete a class subject',
      notes: 'Returns the deleted row. Also deletes its assignments, materials, quizzes, timetable entries and discussions.',
      roles: ADMIN,
      returns: 'ClassSubject'
    }
  },
  schemas: {
    ClassSubject: {
      type: 'object',
      properties: {
        id: genericId,
        class_id: genericId,
        subject_id: genericId,
        teacher_id: genericId,
        created_at: dateTimeField
      }
    },
    ClassSubjectCreateRequest: {
      type: 'object',
      required: ['class_id', 'subject_id', 'teacher_id'],
      properties: {
        class_id: genericId,
        subject_id: genericId,
        teacher_id: genericId
      }
    },
    ClassSubjectUpdateRequest: {
      type: 'object',
      properties: {
        class_id: genericId,
        subject_id: genericId,
        teacher_id: genericId
      }
    }
  },
  requestExamples: {
    ClassSubjectCreateRequest: {
      class_id: '44444444-4444-4444-8444-444444444444',
      subject_id: '45454545-4545-4545-8545-454545454545',
      teacher_id: '56565656-5656-4656-8656-565656565656'
    },
    ClassSubjectUpdateRequest: { teacher_id: '56565656-5656-4656-8656-565656565656' }
  }
};
