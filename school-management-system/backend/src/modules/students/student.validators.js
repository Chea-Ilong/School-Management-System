import { body } from 'express-validator';
import { withValidation, idParam, optionalStringBody } from '../../shared/validation/rules.js';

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
