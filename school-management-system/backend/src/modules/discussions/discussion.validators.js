import { body } from 'express-validator';
import { withValidation, idParam, optionalStringBody } from '../../shared/validation/rules.js';

export const discussionThreadCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  optionalStringBody('body', 5000)
]);

export const discussionMessageCreateRules = withValidation([
  idParam(),
  body('message').isString().trim().notEmpty().withMessage('message is required')
]);

export const discussionThreadLockRules = withValidation([
  idParam(),
  body('locked').isBoolean().withMessage('locked must be a boolean')
]);
