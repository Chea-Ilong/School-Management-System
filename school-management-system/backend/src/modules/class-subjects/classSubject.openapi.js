import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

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
  resourceSchemas: {
    'class-subjects': 'ClassSubject'
  },
  requestSchemas: {
    'POST /api/class-subjects': 'ClassSubjectCreateRequest',
    'PUT /api/class-subjects/{id}': 'ClassSubjectUpdateRequest'
  },
  roleNotesByPrefix: {
    '/api/class-subjects': 'Admin, teacher, and student roles; writes are admin-only.'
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
  },
  responseExamples: {
    'POST /api/class-subjects': examples.ClassSubject
  }
};
