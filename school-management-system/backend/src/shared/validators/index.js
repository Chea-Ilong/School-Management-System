import { body, param } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';

const withValidation = (rules) => [...rules, validate];

const idParam = (field = 'id') =>
  param(field).isUUID().withMessage(`${field} must be a valid UUID`);

const optionalUuidBody = (field) =>
  body(field)
    .optional({ values: 'falsy' })
    .isUUID()
    .withMessage(`${field} must be a valid UUID`);

const optionalStringBody = (field, max = 500) =>
  body(field)
    .optional({ values: 'null' })
    .isString()
    .trim()
    .isLength({ max })
    .withMessage(`${field} must be a string with at most ${max} characters`);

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

export const authLoginRules = withValidation([
  body('email').isEmail().withMessage('email must be a valid email address'),
  body('password').isString().trim().notEmpty().withMessage('password is required')
]);

export const studentCreateRules = withValidation([
  body('user_id').isUUID().withMessage('user_id must be a valid UUID'),
  body('student_code').isString().trim().notEmpty().withMessage('student_code is required'),
  body('date_of_birth').optional({ values: 'falsy' }).isISO8601().withMessage('date_of_birth must be a valid date'),
  optionalStringBody('gender', 50),
  optionalStringBody('phone', 50),
  optionalStringBody('address', 300)
]);

export const studentUpdateRules = withValidation([
  idParam(),
  body('user_id').optional().isUUID().withMessage('user_id must be a valid UUID'),
  body('student_code').optional().isString().trim().notEmpty().withMessage('student_code is required'),
  body('date_of_birth').optional({ values: 'falsy' }).isISO8601().withMessage('date_of_birth must be a valid date'),
  optionalStringBody('gender', 50),
  optionalStringBody('phone', 50),
  optionalStringBody('address', 300)
]);

export const teacherCreateRules = withValidation([
  body('user_id').isUUID().withMessage('user_id must be a valid UUID'),
  body('teacher_code').isString().trim().notEmpty().withMessage('teacher_code is required'),
  optionalStringBody('specialization', 150),
  optionalStringBody('phone', 50)
]);

export const teacherUpdateRules = withValidation([
  idParam(),
  body('user_id').optional().isUUID().withMessage('user_id must be a valid UUID'),
  body('teacher_code').optional().isString().trim().notEmpty().withMessage('teacher_code is required'),
  optionalStringBody('specialization', 150),
  optionalStringBody('phone', 50)
]);

export const classCreateRules = withValidation([
  body('class_name').isString().trim().notEmpty().withMessage('class_name is required'),
  optionalStringBody('grade_level', 50),
  optionalStringBody('section', 50),
  body('academic_year').isString().trim().notEmpty().withMessage('academic_year is required'),
  optionalUuidBody('homeroom_teacher_id')
]);

export const classUpdateRules = withValidation([
  idParam(),
  body('class_name').optional().isString().trim().notEmpty().withMessage('class_name is required'),
  optionalStringBody('grade_level', 50),
  optionalStringBody('section', 50),
  body('academic_year').optional().isString().trim().notEmpty().withMessage('academic_year is required'),
  optionalUuidBody('homeroom_teacher_id')
]);

export const subjectCreateRules = withValidation([
  body('subject_name').isString().trim().notEmpty().withMessage('subject_name is required'),
  body('subject_code').isString().trim().notEmpty().withMessage('subject_code is required')
]);

export const subjectUpdateRules = withValidation([
  idParam(),
  body('subject_name').optional().isString().trim().notEmpty().withMessage('subject_name is required'),
  body('subject_code').optional().isString().trim().notEmpty().withMessage('subject_code is required')
]);

export const classSubjectCreateRules = withValidation([
  body('class_id').isUUID().withMessage('class_id must be a valid UUID'),
  body('subject_id').isUUID().withMessage('subject_id must be a valid UUID'),
  body('teacher_id').isUUID().withMessage('teacher_id must be a valid UUID')
]);

export const classSubjectUpdateRules = withValidation([
  idParam(),
  body('class_id').optional().isUUID().withMessage('class_id must be a valid UUID'),
  body('subject_id').optional().isUUID().withMessage('subject_id must be a valid UUID'),
  body('teacher_id').optional().isUUID().withMessage('teacher_id must be a valid UUID')
]);

export const enrollmentCreateRules = withValidation([
  body('student_id').isUUID().withMessage('student_id must be a valid UUID'),
  body('class_id').isUUID().withMessage('class_id must be a valid UUID')
]);

export const attendanceCreateRules = withValidation([
  body('student_id').isUUID().withMessage('student_id must be a valid UUID'),
  body('class_id').isUUID().withMessage('class_id must be a valid UUID'),
  body('date').isISO8601().withMessage('date must be a valid date'),
  body('status').isIn(['present', 'absent', 'late']).withMessage('status must be present, absent, or late'),
  optionalUuidBody('marked_by')
]);

export const attendanceUpdateRules = withValidation([
  idParam(),
  body('student_id').optional().isUUID().withMessage('student_id must be a valid UUID'),
  body('class_id').optional().isUUID().withMessage('class_id must be a valid UUID'),
  body('date').optional().isISO8601().withMessage('date must be a valid date'),
  body('status').optional().isIn(['present', 'absent', 'late']).withMessage('status must be present, absent, or late'),
  optionalUuidBody('marked_by')
]);

export const assignmentCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('description', 1000),
  body('due_date').optional({ values: 'falsy' }).isISO8601().withMessage('due_date must be a valid date-time'),
  optionalUuidBody('created_by')
]);

export const assignmentUpdateRules = withValidation([
  idParam(),
  body('class_subject_id').optional().isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('title').optional().isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('description', 1000),
  body('due_date').optional({ values: 'falsy' }).isISO8601().withMessage('due_date must be a valid date-time'),
  optionalUuidBody('created_by')
]);

export const gradeCreateRules = withValidation([
  body('assignment_id').isUUID().withMessage('assignment_id must be a valid UUID'),
  body('student_id').isUUID().withMessage('student_id must be a valid UUID'),
  body('score').isFloat({ min: 0, max: 100 }).withMessage('score must be a number between 0 and 100'),
  optionalStringBody('feedback', 1000),
  optionalUuidBody('graded_by')
]);

export const gradeUpdateRules = withValidation([
  idParam(),
  body('assignment_id').optional().isUUID().withMessage('assignment_id must be a valid UUID'),
  body('student_id').optional().isUUID().withMessage('student_id must be a valid UUID'),
  body('score').optional().isFloat({ min: 0, max: 100 }).withMessage('score must be a number between 0 and 100'),
  optionalStringBody('feedback', 1000),
  optionalUuidBody('graded_by')
]);

export const announcementCreateRules = withValidation([
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  body('content').isString().trim().notEmpty().withMessage('content is required'),
  body('target_role')
    .optional({ values: 'null' })
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('target_role must be admin, teacher, student, or parent'),
  optionalUuidBody('class_id'),
  optionalUuidBody('posted_by')
]);

export const announcementUpdateRules = withValidation([
  idParam(),
  body('title').optional().isString().trim().notEmpty().withMessage('title is required'),
  body('content').optional().isString().trim().notEmpty().withMessage('content is required'),
  body('target_role')
    .optional({ values: 'null' })
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('target_role must be admin, teacher, student, or parent'),
  optionalUuidBody('class_id'),
  optionalUuidBody('posted_by')
]);

export const materialCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('description', 1000),
  optionalStringBody('resource_url', 1000),
  optionalUuidBody('created_by')
]);

export const submissionSaveRules = withValidation([
  body('assignment_id').isUUID().withMessage('assignment_id must be a valid UUID'),
  optionalStringBody('submission_text', 5000),
  optionalStringBody('submission_url', 1000)
]);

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

export const timetableEntryCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('day_of_week').isInt({ min: 1, max: 7 }).withMessage('day_of_week must be between 1 and 7'),
  body('start_time').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('start_time must be a valid time'),
  body('end_time').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('end_time must be a valid time'),
  optionalStringBody('room', 120),
  optionalStringBody('period_label', 120),
  body().custom((payload) => {
    if (payload.start_time && payload.end_time && payload.start_time >= payload.end_time) {
      throw new Error('end_time must be later than start_time');
    }

    return true;
  })
]);

export const timetableEntryUpdateRules = withValidation([
  idParam(),
  body('class_subject_id').optional().isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('day_of_week').optional().isInt({ min: 1, max: 7 }).withMessage('day_of_week must be between 1 and 7'),
  body('start_time').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('start_time must be a valid time'),
  body('end_time').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('end_time must be a valid time'),
  optionalStringBody('room', 120),
  optionalStringBody('period_label', 120),
  body().custom((payload) => {
    if (payload.start_time && payload.end_time && payload.start_time >= payload.end_time) {
      throw new Error('end_time must be later than start_time');
    }

    return true;
  })
]);

export const calendarEventCreateRules = withValidation([
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('description', 2000),
  body('event_type')
    .isIn(['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'])
    .withMessage('event_type must be class, exam, meeting, holiday, deadline, or activity'),
  body('starts_at').isISO8601().withMessage('starts_at must be a valid date-time'),
  body('ends_at').isISO8601().withMessage('ends_at must be a valid date-time'),
  optionalStringBody('location', 200),
  optionalUuidBody('class_id'),
  body('target_role')
    .optional({ values: 'null' })
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('target_role must be admin, teacher, student, or parent'),
  body().custom((payload) => {
    if (payload.starts_at && payload.ends_at && new Date(payload.starts_at) > new Date(payload.ends_at)) {
      throw new Error('ends_at must be later than starts_at');
    }

    return true;
  })
]);

export const calendarEventUpdateRules = withValidation([
  idParam(),
  body('title').optional().isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('description', 2000),
  body('event_type')
    .optional()
    .isIn(['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'])
    .withMessage('event_type must be class, exam, meeting, holiday, deadline, or activity'),
  body('starts_at').optional().isISO8601().withMessage('starts_at must be a valid date-time'),
  body('ends_at').optional().isISO8601().withMessage('ends_at must be a valid date-time'),
  optionalStringBody('location', 200),
  optionalUuidBody('class_id'),
  body('target_role')
    .optional({ values: 'null' })
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('target_role must be admin, teacher, student, or parent'),
  body().custom((payload) => {
    if (payload.starts_at && payload.ends_at && new Date(payload.starts_at) > new Date(payload.ends_at)) {
      throw new Error('ends_at must be later than starts_at');
    }

    return true;
  })
]);

export const reportCardGenerateRules = withValidation([
  body('student_id').isUUID().withMessage('student_id must be a valid UUID'),
  body('class_id').isUUID().withMessage('class_id must be a valid UUID'),
  body('term_label').isString().trim().notEmpty().withMessage('term_label is required'),
  body('academic_year').isString().trim().notEmpty().withMessage('academic_year is required'),
  optionalStringBody('teacher_comment', 2000),
  optionalStringBody('admin_comment', 2000)
]);

export const reportCardPublishRules = withValidation([
  idParam(),
  optionalStringBody('admin_comment', 2000)
]);

export const discussionThreadCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('body', 5000)
]);

export const discussionMessageCreateRules = withValidation([
  idParam(),
  body('message').isString().trim().notEmpty().withMessage('message is required')
]);

export const discussionThreadLockRules = withValidation([
  idParam(),
  body('locked').isBoolean().withMessage('locked must be a boolean')
]);

export const invoiceCreateRules = withValidation([
  body('user_id').isUUID().withMessage('user_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('amount must be positive'),
  body('due_date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('due_date must use YYYY-MM-DD'),
  body('description').optional().isString().trim().notEmpty().withMessage('description must be a non-empty string'),
  body('status').optional().isIn(['pending', 'paid', 'cancelled', 'overdue']).withMessage('status must be pending, paid, cancelled, or overdue')
]);

export const leaveRequestCreateRules = withValidation([
  optionalUuidBody('user_id'),
  optionalUuidBody('student_id'),
  body('start_date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('start_date must use YYYY-MM-DD'),
  body('end_date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('end_date must use YYYY-MM-DD'),
  body('reason').isString().trim().isLength({ min: 5 }).withMessage('reason must be at least 5 characters'),
  body('doctor_note_url').optional().isURL().withMessage('doctor_note_url must be a valid URL'),
  body('status').optional().isIn(['pending', 'approved', 'rejected']).withMessage('status must be pending, approved, or rejected')
]);

export const userUpdateRules = withValidation([
  idParam(),
  body('auth_user_id').optional().isUUID().withMessage('auth_user_id must be a valid UUID'),
  body('full_name').optional().isString().trim().notEmpty().withMessage('full_name is required'),
  body('email').optional().isEmail().withMessage('email must be a valid email address'),
  body('password')
    .optional()
    .isString()
    .isLength({ min: 8 })
    .withMessage('password must be at least 8 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('role must be admin, teacher, student, or parent')
]);

export const userCreateRules = withValidation([
  body('full_name').isString().trim().notEmpty().withMessage('full_name is required'),
  body('email').isEmail().withMessage('email must be a valid email address'),
  body('password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('password must be at least 8 characters'),
  body('role')
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('role must be admin, teacher, student, or parent')
]);

export const entityIdRules = withValidation([idParam()]);
export const studentTranscriptRules = withValidation([idParam('studentId')]);

export const parentCreateRules = withValidation([body('user_id').isUUID().withMessage('user_id must be a valid UUID'), optionalStringBody('phone', 50), optionalStringBody('address', 300)]);
export const studentParentLinkRules = withValidation([idParam('parentId'), idParam('studentId'), optionalStringBody('relationship_type', 50)]);
