import { genericId, dateTimeField, ADMIN, SCHOOL } from '../../shared/docs/schemaFields.js';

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
  operations: {
    'GET /api/report-cards': {
      summary: 'List report cards',
      notes: 'Filters apply to admins only.',
      roles: SCHOOL,
      scope: 'Teachers see drafts and published cards for the classes they teach; students only their own published cards.',
      list: 'adminPaged',
      filters: ['student_id', 'class_id', 'term_label', 'academic_year', 'status'],
      returns: 'ReportCard'
    },
    'POST /api/report-cards': {
      summary: 'Generate a report card',
      notes:
        'Calculates the averages from grades, quiz attempts and attendance. Generating the same student, class, term and year again recalculates the card and turns it back into a draft, even if it was published.',
      roles: ADMIN,
      body: 'ReportCardGenerateRequest',
      status: { 201: 'New report card', 200: 'Existing report card recalculated' },
      returns: 'ReportCard'
    },
    'GET /api/report-cards/transcript/{studentId}': {
      summary: "List a student's published report cards",
      roles: SCHOOL,
      scope: 'Teachers are limited to students in their classes; students to themselves.',
      list: 'array',
      returns: 'ReportCard',
      example: { ...examples.ReportCard, status: 'published', published_at: '2026-04-20T08:00:00.000Z' }
    },
    'GET /api/report-cards/{id}': {
      summary: 'Get a report card',
      roles: SCHOOL,
      scope: 'Teachers are limited to the classes they teach; students to their own published cards.',
      returns: 'ReportCard'
    },
    'PUT /api/report-cards/{id}/publish': {
      summary: 'Publish a report card',
      notes: 'Makes it visible to the student and notifies them and their parents.',
      roles: ADMIN,
      body: 'ReportCardPublishRequest',
      bodyOptional: true,
      returns: 'ReportCard',
      example: { ...examples.ReportCard, status: 'published', published_at: '2026-04-20T08:00:00.000Z' }
    }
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
        overall_score: {
          type: 'number',
          format: 'float',
          description: 'Coursework counts for 60% and quizzes for 40%; if only one exists it counts fully.'
        },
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
        attendance_rate: {
          type: 'number',
          format: 'float',
          nullable: true,
          description: 'Percentage. A late day counts as half, an excused day as absent. Null without attendance.'
        },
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
        teacher_comment: { type: 'string', maxLength: 2000 },
        admin_comment: { type: 'string', maxLength: 2000 }
      }
    },
    ReportCardPublishRequest: {
      type: 'object',
      properties: {
        admin_comment: { type: 'string', maxLength: 2000 }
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
  }
};
