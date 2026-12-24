import { body } from 'express-validator';
import { withValidation, idParam, optionalUuidBody, optionalStringBody } from '../../shared/validation/rules.js';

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
