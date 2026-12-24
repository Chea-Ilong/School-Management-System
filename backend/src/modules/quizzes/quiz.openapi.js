import { genericId, dateTimeField, SCHOOL, TEACHER, STUDENT } from '../../shared/docs/schemaFields.js';

const CLASS_SCOPE = 'Teachers are limited to class subjects they teach; students to their enrolled classes.';
const ATTEMPT_SCOPE = 'Teachers are limited to quizzes in class subjects they teach; students to their own attempts.';
const HIDDEN_ANSWERS = 'Students get the questions without `correct_option` and `expected_answer`.';

export const examples = {
  Quiz: {
    id: '77777777-7777-4777-8777-777777777777',
    title: 'Science Quiz 1',
    attempt_limit: 1,
    questions: [
      {
        id: '87878787-8787-4787-8787-878787878787',
        bank_question_id: null,
        prompt: 'Water formula?',
        question_type: 'multiple_choice',
        options: ['H2O', 'CO2'],
        correct_option: 0,
        expected_answer: null,
        points: 5,
        sort_order: 1
      }
    ]
  },
  QuizAttempt: {
    id: '78787878-7878-4878-8878-787878787878',
    quiz_id: '77777777-7777-4777-8777-777777777777',
    student_id: '22222222-2222-4222-8222-222222222222',
    attempt_number: 1,
    answers: [{ question_id: '87878787-8787-4787-8787-878787878787', question_type: 'multiple_choice', selected_option: 0, auto_score: 5 }],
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

const { correct_option: _correctOption, ...bankQuestionWithoutAnswer } = examples.QuizBankQuestion;

export default {
  examples,
  tagDescriptions: {
    'Quiz Attempts': 'Submitted quiz attempts and manual review.',
    'Quiz Bank': 'Reusable teacher quiz question bank.',
    Quizzes: 'Quiz creation, listing, details, and student attempts.'
  },
  operations: {
    'GET /api/quizzes': {
      summary: 'List quizzes',
      notes: HIDDEN_ANSWERS,
      roles: SCHOOL,
      scope: CLASS_SCOPE,
      list: 'adminPaged',
      filters: ['class_subject_id', 'created_by'],
      returns: 'Quiz'
    },
    'POST /api/quizzes': {
      summary: 'Create a quiz',
      notes: 'Questions are copied into the quiz, so later changes to the question bank do not affect it.',
      roles: TEACHER,
      scope: 'Only for a class subject they teach, and with their own question bank entries.',
      body: 'QuizCreateRequest',
      returns: 'Quiz'
    },
    'GET /api/quizzes/{id}': {
      summary: 'Get a quiz',
      notes: HIDDEN_ANSWERS,
      roles: SCHOOL,
      scope: CLASS_SCOPE,
      returns: 'Quiz'
    },
    'POST /api/quizzes/{id}/attempts': {
      summary: 'Submit a quiz attempt',
      notes:
        'Multiple-choice questions are scored at once. A quiz with an essay question stays `needs_grading` until a teacher reviews it. Answers 403 when the quiz is not open or the attempt limit is reached.',
      roles: STUDENT,
      scope: 'Only for a quiz in a class they are enrolled in.',
      body: 'QuizSubmitAttemptRequest',
      returns: 'QuizAttempt'
    },
    'GET /api/quiz-attempts': {
      summary: 'List quiz attempts',
      roles: SCHOOL,
      scope: ATTEMPT_SCOPE,
      list: 'adminPaged',
      filters: ['quiz_id', 'student_id', 'status'],
      returns: 'QuizAttempt'
    },
    'GET /api/quiz-attempts/{id}': {
      summary: 'Get a quiz attempt',
      roles: SCHOOL,
      scope: ATTEMPT_SCOPE,
      returns: 'QuizAttempt'
    },
    'PUT /api/quiz-attempts/{id}/review': {
      summary: 'Grade the essay answers of an attempt',
      notes: 'A score may not exceed the points of its question. Marks the attempt as graded.',
      roles: TEACHER,
      scope: 'Only for a class subject they teach.',
      body: 'QuizAttemptReviewRequest',
      returns: 'QuizAttempt'
    },
    'GET /api/quiz-bank': {
      summary: 'List your question bank',
      roles: TEACHER,
      scope: 'Only their own questions.',
      list: 'array',
      filters: ['class_subject_id', 'question_type'],
      returns: 'QuizBankQuestion'
    },
    'POST /api/quiz-bank': {
      summary: 'Add a question to your question bank',
      notes: 'The response leaves out `correct_option` and `expected_answer`.',
      roles: TEACHER,
      scope: 'The class subject, if given, must be one they teach.',
      body: 'QuizBankQuestionCreateRequest',
      returns: 'QuizBankQuestion',
      example: bankQuestionWithoutAnswer
    }
  },
  schemas: {
    QuizQuestion: {
      type: 'object',
      properties: {
        id: { ...genericId, description: 'Send this as `question_id` when answering or reviewing.' },
        bank_question_id: { ...genericId, nullable: true },
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        options: {
          type: 'array',
          items: { type: 'string' }
        },
        correct_option: { type: 'integer', nullable: true },
        expected_answer: { type: 'string', nullable: true },
        points: { type: 'number', format: 'float' },
        sort_order: { type: 'integer' }
      }
    },
    QuizQuestionInput: {
      type: 'object',
      required: ['prompt'],
      properties: {
        bank_question_id: { ...genericId, description: 'One of your own question bank entries this question comes from.' },
        prompt: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'], default: 'multiple_choice' },
        options: { type: 'array', minItems: 2, items: { type: 'string' }, description: 'Multiple choice only.' },
        correct_option: { type: 'integer', minimum: 0, description: 'Multiple choice only. Zero-based index into `options`.' },
        expected_answer: { type: 'string', description: 'Essay only.' },
        points: { type: 'number', maximum: 100, default: 1 }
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
        selected_option: { type: 'integer', minimum: 0, description: 'Multiple choice. Zero-based option index.' },
        response_text: { type: 'string', description: 'Essay.' }
      }
    },
    QuizAttemptAnswer: {
      type: 'object',
      properties: {
        question_id: { type: 'string' },
        question_type: { type: 'string', enum: ['multiple_choice', 'essay'] },
        selected_option: { type: 'integer', nullable: true },
        response_text: { type: 'string', nullable: true },
        auto_score: { type: 'number', format: 'float' },
        manual_score: { type: 'number', format: 'float' },
        review_comment: { type: 'string', nullable: true }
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
          items: { $ref: '#/components/schemas/QuizAttemptAnswer' }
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
        description: { type: 'string', maxLength: 1000 },
        available_from: dateTimeField,
        due_date: dateTimeField,
        time_limit_minutes: { type: 'integer', minimum: 1, maximum: 600 },
        attempt_limit: { type: 'integer', minimum: 1, maximum: 20, default: 1 },
        questions: {
          type: 'array',
          minItems: 1,
          items: { $ref: '#/components/schemas/QuizQuestionInput' }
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
              review_comment: { type: 'string', maxLength: 1000 }
            }
          }
        },
        feedback: { type: 'string', maxLength: 2000 }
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
    QuizSubmitAttemptRequest: { answers: [{ question_id: '87878787-8787-4787-8787-878787878787', selected_option: 0 }] },
    QuizBankQuestionCreateRequest: {
      class_subject_id: '66666666-6666-4666-8666-666666666666',
      prompt: 'Water formula?',
      question_type: 'multiple_choice',
      options: ['H2O', 'CO2'],
      correct_option: 0,
      default_points: 5
    },
    QuizAttemptReviewRequest: { reviews: [{ question_id: '87878787-8787-4787-8787-878787878787', manual_score: 4, review_comment: 'Good explanation.' }], feedback: 'Reviewed by teacher.' }
  }
};
