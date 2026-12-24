import { body } from 'express-validator';
import { withValidation, idParam } from '../../shared/validation/rules.js';

export const subjectCreateRules = withValidation([
  body('subject_name').isString().trim().notEmpty().withMessage('subject_name is required'),
  body('subject_code').isString().trim().notEmpty().withMessage('subject_code is required')
]);

export const subjectUpdateRules = withValidation([
  idParam(),
  body('subject_name').optional().isString().trim().notEmpty().withMessage('subject_name is required'),
  body('subject_code').optional().isString().trim().notEmpty().withMessage('subject_code is required')
]);
