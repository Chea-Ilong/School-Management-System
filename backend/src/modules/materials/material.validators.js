import { body } from 'express-validator';
import { withValidation, optionalUuidBody, optionalStringBody } from '../../shared/validation/rules.js';

export const materialCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('description', 1000),
  optionalStringBody('resource_url', 1000),
  optionalUuidBody('created_by')
]);
