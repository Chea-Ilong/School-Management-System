import { body } from 'express-validator';
import { withValidation, idParam, optionalStringBody } from '../../shared/validation/rules.js';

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
