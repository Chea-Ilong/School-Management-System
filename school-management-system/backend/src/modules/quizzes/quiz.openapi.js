import { genericId, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Quiz: {
    id: '77777777-7777-4777-8777-777777777777',
    title: 'Science Quiz 1',
    attempt_limit: 1,
    questions: [{ question_id: 'q1', prompt: 'Water formula?', question_type: 'multiple_choice' }]
  },
  QuizAttempt: {
    id: '78787878-7878-4878-8878-787878787878',
    quiz_id: '77777777-7777-4777-8777-777777777777',
    student_id: '22222222-2222-4222-8222-222222222222',
    attempt_number: 1,
    answers: [{ question_id: 'q1', selected_option: 0 }],
    status: 'graded',
    score: 5,
    max_score: 5
  },
  QuizBankQuestion: {
    id: '79797979-7979-4979-8979-797979797979',
    teacher_id: '56565656-5656-4656-8656-565656565656',
    class_subject_id: '66666666-6666-4666-8666-666666666666',
    prompt: 'Water formula?',
    question_type: 'multiple_choice',
    options: ['H2O', 'CO2'],
    correct_option: 0,
    default_points: 5
  }
};

export default {
  examples,
  tagDescriptions: {
    'Quiz Attempts': 'Submitted quiz attempts and manual review.',
    'Quiz Bank': 'Reusable teacher quiz question bank.',
    Quizzes: 'Quiz creation, listing, details, and student attempts.'
  },
  resourceSchemas: {
    quizzes: 'Quiz',
    'quiz-attempts': 'QuizAttempt',
    'quiz-bank': 'QuizBankQuestion'
  },
  requestSchemas: {
    'POST /api/quizzes': 'QuizCreateRequest',
    'POST /api/quizzes/{id}/attempts': 'QuizSubmitAttemptRequest',
    'POST /api/quiz-bank': 'QuizBankQuestionCreateRequest',
    'PUT /api/quiz-attempts/{id}/review': 'QuizAttemptReviewRequest'
  },
  roleNotesByPrefix: {
    '/api/quiz-bank': 'Teacher only.',
    '/api/quizzes/{id}/attempts': 'Student only.',
    '/api/quizzes': 'Admin, teacher, and student roles; creation is teacher-only.',
    '/api/quiz-attempts': 'Admin, teacher, and student roles; review is teacher-only.'
  },
  schemas: {
    QuizQuestion: {
      type: 'object',
      required: ['prompt', 'question_type'],
      properties: {
        question_id: { type: 'string' },
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        options: {
          type: 'array',
          items: { type: 'string' }
        },
        correct_option: { type: 'integer', nullable: true },
        expected_answer: { type: 'string', nullable: true },
        points: { type: 'number', format: 'float', minimum: 0.1 }
      }
    },
    Quiz: {
      type: 'object',
      properties: {
        id: genericId,
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        questions: {
          type: 'array',
          items: { $ref: '#/components/schemas/QuizQuestion' }
        },
        available_from: { ...dateTimeField, nullable: true },
        due_date: { ...dateTimeField, nullable: true },
        time_limit_minutes: { type: 'integer', nullable: true },
        attempt_limit: { type: 'integer', minimum: 1, maximum: 20 },
        created_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    QuizAnswer: {
      type: 'object',
      required: ['question_id'],
      properties: {
        question_id: { type: 'string' },
        selected_option: { type: 'integer', nullable: true },
        response_text: { type: 'string', nullable: true }
      }
    },
    QuizAttempt: {
      type: 'object',
      properties: {
        id: genericId,
        quiz_id: genericId,
        student_id: genericId,
        attempt_number: { type: 'integer' },
        answers: {
          type: 'array',
          items: { $ref: '#/components/schemas/QuizAnswer' }
        },
        status: { type: 'string', enum: ['submitted', 'needs_grading', 'graded'] },
        auto_score: { type: 'number', format: 'float' },
        manual_score: { type: 'number', format: 'float' },
        score: { type: 'number', format: 'float' },
        max_score: { type: 'number', format: 'float' },
        feedback: { type: 'string', nullable: true },
        graded_by: { ...genericId, nullable: true },
        graded_at: { ...dateTimeField, nullable: true },
        started_at: dateTimeField,
        submitted_at: dateTimeField
      }
    },
    QuizBankQuestion: {
      type: 'object',
      properties: {
        id: genericId,
        teacher_id: genericId,
        class_subject_id: { ...genericId, nullable: true },
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        options: { type: 'array', items: { type: 'string' } },
        correct_option: { type: 'integer', nullable: true },
        expected_answer: { type: 'string', nullable: true },
        default_points: { type: 'number', format: 'float' },
        created_at: dateTimeField
      }
    },
    QuizCreateRequest: {
      type: 'object',
      required: ['class_subject_id', 'title', 'questions'],
      properties: {
        class_subject_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        available_from: dateTimeField,
        due_date: dateTimeField,
        time_limit_minutes: { type: 'integer', minimum: 1, maximum: 600 },
        attempt_limit: { type: 'integer', minimum: 1, maximum: 20 },
        questions: {
          type: 'array',
          minItems: 1,
          items: { $ref: '#/components/schemas/QuizQuestion' }
        }
      }
    },
    QuizSubmitAttemptRequest: {
      type: 'object',
      required: ['answers'],
      properties: {
        answers: {
          type: 'array',
          items: { $ref: '#/components/schemas/QuizAnswer' }
        }
      }
    },
    QuizBankQuestionCreateRequest: {
      type: 'object',
      required: ['prompt', 'question_type'],
      properties: {
        class_subject_id: genericId,
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        options: { type: 'array', items: { type: 'string' } },
        correct_option: { type: 'integer' },
        expected_answer: { type: 'string' },
        default_points: { type: 'number', minimum: 0.1, maximum: 100 }
      }
    },
    QuizAttemptReviewRequest: {
      type: 'object',
      required: ['reviews'],
      properties: {
        reviews: {
          type: 'array',
          items: {
            type: 'object',
            required: ['question_id', 'manual_score'],
            properties: {
              question_id: { type: 'string' },
              manual_score: { type: 'number', minimum: 0, maximum: 100 },
              review_comment: { type: 'string' }
            }
          }
        },
        feedback: { type: 'string' }
      }
    }
  },
  requestExamples: {
    QuizCreateRequest: {
      class_subject_id: '66666666-6666-4666-8666-666666666666',
      title: 'Science Quiz 2',
      attempt_limit: 2,
      questions: [{ prompt: 'Water formula?', question_type: 'multiple_choice', options: ['H2O', 'CO2'], correct_option: 0, points: 5 }]
    },
    QuizSubmitAttemptRequest: { answers: [{ question_id: 'q1', selected_option: 0 }] },
    QuizBankQuestionCreateRequest: {
      class_subject_id: '66666666-6666-4666-8666-666666666666',
      prompt: 'Water formula?',
      question_type: 'multiple_choice',
      options: ['H2O', 'CO2'],
      correct_option: 0,
      default_points: 5
    },
    QuizAttemptReviewRequest: { reviews: [{ question_id: 'q2', manual_score: 4, review_comment: 'Good explanation.' }], feedback: 'Reviewed by teacher.' }
  },
  responseExamples: {
    'POST /api/quizzes': examples.Quiz,
    'POST /api/quizzes/{id}/attempts': examples.QuizAttempt,
    'POST /api/quiz-bank': examples.QuizBankQuestion,
    'PUT /api/quiz-attempts/{id}/review': examples.QuizAttempt
  }
};
