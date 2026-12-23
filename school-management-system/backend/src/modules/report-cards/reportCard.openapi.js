import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  ReportCard: {
    id: '82828282-8282-4282-8282-828282828282',
    student_id: '22222222-2222-4222-8222-222222222222',
    class_id: '44444444-4444-4444-8444-444444444444',
    term_label: 'Term 1',
    academic_year: '2026-2027',
    status: 'draft',
    overall_average: 88.5,
    attendance_rate: 96.2,
    entries: [
      {
        class_subject_id: '66666666-6666-4666-8666-666666666666',
        overall_score: 91,
        letter_grade: 'A'
      }
    ]
  }
};

export default {
  examples,
  tagDescriptions: {
    'Report Cards': 'Report generation, publishing, and transcript retrieval.'
  },
  resourceSchemas: {
    'report-cards': 'ReportCard'
  },
  requestSchemas: {
    'POST /api/report-cards': 'ReportCardGenerateRequest',
    'PUT /api/report-cards/{id}/publish': 'ReportCardPublishRequest'
  },
  responseSchemas: {
    'GET /api/report-cards/transcript/{studentId}': 'ReportCard'
  },
  roleNotesByPrefix: {
    '/api/report-cards': 'Admin, teacher, and student roles; generation and publish are admin-only.'
  },
  schemas: {
    ReportCardEntry: {
      type: 'object',
      properties: {
        id: genericId,
        report_card_id: genericId,
        class_subject_id: genericId,
        coursework_average: { type: 'number', format: 'float', nullable: true },
        quiz_average: { type: 'number', format: 'float', nullable: true },
        overall_score: { type: 'number', format: 'float' },
        letter_grade: { type: 'string', nullable: true },
        remarks: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    ReportCard: {
      type: 'object',
      properties: {
        id: genericId,
        student_id: genericId,
        class_id: genericId,
        term_label: { type: 'string' },
        academic_year: { type: 'string' },
        status: { type: 'string', enum: ['draft', 'published'] },
        overall_average: { type: 'number', format: 'float' },
        attendance_rate: { type: 'number', format: 'float', nullable: true },
        teacher_comment: { type: 'string', nullable: true },
        admin_comment: { type: 'string', nullable: true },
        generated_by: { ...genericId, nullable: true },
        published_at: { ...dateTimeField, nullable: true },
        created_at: dateTimeField,
        entries: {
          type: 'array',
          items: { $ref: '#/components/schemas/ReportCardEntry' }
        }
      }
    },
    ReportCardGenerateRequest: {
      type: 'object',
      required: ['student_id', 'class_id', 'term_label', 'academic_year'],
      properties: {
        student_id: genericId,
        class_id: genericId,
        term_label: { type: 'string' },
        academic_year: { type: 'string' },
        teacher_comment: { type: 'string' },
        admin_comment: { type: 'string' }
      }
    },
    ReportCardPublishRequest: {
      type: 'object',
      properties: {
        admin_comment: { type: 'string' }
      }
    }
  },
  requestExamples: {
    ReportCardGenerateRequest: {
      student_id: '22222222-2222-4222-8222-222222222222',
      class_id: '44444444-4444-4444-8444-444444444444',
      term_label: 'Term 1',
      academic_year: '2026-2027',
      teacher_comment: 'Strong progress this term.'
    },
    ReportCardPublishRequest: { admin_comment: 'Approved for parent portal.' }
  },
  responseExamples: {
    'POST /api/report-cards': examples.ReportCard,
    'PUT /api/report-cards/{id}/publish': { ...examples.ReportCard, status: 'published', published_at: '2026-04-20T08:00:00.000Z' }
  }
};
