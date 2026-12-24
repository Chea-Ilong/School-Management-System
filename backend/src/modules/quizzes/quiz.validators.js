import { body } from 'express-validator';
import { withValidation, idParam, optionalStringBody } from '../../shared/validation/rules.js';

const validateQuizQuestions = (questions, fieldName = 'questions') => {
  if (!Array.isArray(questions) || questions.length < 1) {
    throw new Error(`${fieldName} must contain at least one question`);
  }

  for (const question of questions) {
    const type = question.question_type || 'multiple_choice';
    if (!['multiple_choice', 'essay'].includes(type)) {
      throw new Error('question_type must be multiple_choice or essay');
    }

    if (!String(question.prompt || '').trim()) {
      throw new Error('question prompt is required');
    }

    const points = Number(question.points ?? question.default_points ?? 1);
    if (!Number.isFinite(points) || points <= 0 || points > 100) {
      throw new Error('points must be between 0.1 and 100');
    }

    if (type === 'multiple_choice') {
      if (!Array.isArray(question.options) || question.options.length < 2) {
        throw new Error('multiple-choice questions must contain at least two options');
      }

      if (question.options.some((option) => !String(option || '').trim())) {
        throw new Error('question options must be non-empty strings');
      }

      const correctOption = Number(question.correct_option);
      if (!Number.isInteger(correctOption) || correctOption < 0 || correctOption >= question.options.length) {
        throw new Error('correct_option must point to one of the provided options');
      }
    }
  }

  return true;
};

const validateQuizAnswers = (answers) => {
  if (!Array.isArray(answers)) {
    throw new Error('answers must be an array');
  }

  for (const answer of answers) {
    if (!String(answer.question_id || '').trim()) {
      throw new Error('question_id is required');
    }

    if (answer.selected_option === undefined && !String(answer.response_text || '').trim()) {
      throw new Error('each answer must provide selected_option or response_text');
    }

    if (answer.selected_option !== undefined && (!Number.isInteger(Number(answer.selected_option)) || Number(answer.selected_option) < 0)) {
      throw new Error('selected_option must be a valid zero-based option index');
    }
  }

  return true;
};

export const quizCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('description', 1000),
  body('available_from').optional({ values: 'falsy' }).isISO8601().withMessage('available_from must be a valid date-time'),
  body('due_date').optional({ values: 'falsy' }).isISO8601().withMessage('due_date must be a valid date-time'),
  body('time_limit_minutes').optional({ values: 'falsy' }).isInt({ min: 1, max: 600 }).withMessage('time_limit_minutes must be between 1 and 600'),
  body('attempt_limit').optional({ values: 'falsy' }).isInt({ min: 1, max: 20 }).withMessage('attempt_limit must be between 1 and 20'),
  body('questions').custom((questions) => validateQuizQuestions(questions)),
  body().custom((payload) => {
    if (payload.available_from && payload.due_date && new Date(payload.available_from) > new Date(payload.due_date)) {
      throw new Error('due_date must be later than available_from');
    }

    return true;
  })
]);

export const quizSubmitRules = withValidation([
  idParam(),
  body('answers').custom((answers) => validateQuizAnswers(answers))
]);

export const quizAttemptReviewRules = withValidation([
  idParam(),
  body('reviews').isArray().withMessage('reviews must be an array'),
  body('reviews.*.question_id').isString().trim().notEmpty().withMessage('question_id is required'),
  body('reviews.*.manual_score').isFloat({ min: 0, max: 100 }).withMessage('manual_score must be between 0 and 100'),
  optionalStringBody('reviews.*.review_comment', 1000),
  optionalStringBody('feedback', 2000)
]);

export const quizBankQuestionCreateRules = withValidation([
  body('class_subject_id').optional({ values: 'falsy' }).isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('prompt').isString().trim().notEmpty().withMessage('prompt is required'),
  body('question_type').isIn(['multiple_choice', 'essay']).withMessage('question_type must be multiple_choice or essay'),
  body().custom((payload) => validateQuizQuestions([{ ...payload, points: payload.default_points || 1 }], 'question bank entry')),
  body('default_points').optional({ values: 'falsy' }).isFloat({ min: 0.1, max: 100 }).withMessage('default_points must be between 0.1 and 100')
]);
