import { body } from 'express-validator';
import { withValidation } from '../../shared/validation/rules.js';

export const enrollmentCreateRules = withValidation([
  body('student_id').isUUID().withMessage('student_id must be a valid UUID'),
  body('class_id').isUUID().withMessage('class_id must be a valid UUID')
]);
