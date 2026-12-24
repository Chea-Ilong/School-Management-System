import { body } from 'express-validator';
import { withValidation, idParam } from '../../shared/validation/rules.js';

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
