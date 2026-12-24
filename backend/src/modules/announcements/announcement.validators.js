import { body } from 'express-validator';
import { withValidation, idParam, optionalUuidBody } from '../../shared/validation/rules.js';

export const announcementCreateRules = withValidation([
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  body('content').isString().trim().notEmpty().withMessage('content is required'),
  body('target_role')
    .optional({ values: 'null' })
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('target_role must be admin, teacher, student, or parent'),
  optionalUuidBody('class_id'),
  optionalUuidBody('posted_by')
]);

export const announcementUpdateRules = withValidation([
  idParam(),
  body('title').optional().isString().trim().notEmpty().withMessage('title is required'),
  body('content').optional().isString().trim().notEmpty().withMessage('content is required'),
  body('target_role')
    .optional({ values: 'null' })
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('target_role must be admin, teacher, student, or parent'),
  optionalUuidBody('class_id'),
  optionalUuidBody('posted_by')
]);
