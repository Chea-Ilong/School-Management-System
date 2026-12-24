import { body } from 'express-validator';
import { withValidation, idParam, optionalStringBody } from '../../shared/validation/rules.js';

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
