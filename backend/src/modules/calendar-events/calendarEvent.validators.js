import { body } from 'express-validator';
import { withValidation, idParam, optionalUuidBody, optionalStringBody } from '../../shared/validation/rules.js';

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
