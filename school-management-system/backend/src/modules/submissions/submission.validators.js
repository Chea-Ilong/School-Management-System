import { body } from 'express-validator';
import { withValidation, optionalStringBody } from '../../shared/validation/rules.js';

export const submissionSaveRules = withValidation([
  body('assignment_id').isUUID().withMessage('assignment_id must be a valid UUID'),
  optionalStringBody('submission_text', 5000),
  optionalStringBody('submission_url', 1000)
]);
