import { body } from 'express-validator';
import { withValidation, idParam, optionalUuidBody, optionalStringBody } from '../../shared/validation/rules.js';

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
