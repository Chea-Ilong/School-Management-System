import { body } from 'express-validator';
import { withValidation, idParam, optionalUuidBody } from '../../shared/validation/rules.js';

export const attendanceCreateRules = withValidation([
  body('student_id').isUUID().withMessage('student_id must be a valid UUID'),
  body('class_id').isUUID().withMessage('class_id must be a valid UUID'),
  body('date').isISO8601().withMessage('date must be a valid date'),
  body('status').isIn(['present', 'absent', 'late']).withMessage('status must be present, absent, or late'),
  optionalUuidBody('marked_by')
]);

export const attendanceUpdateRules = withValidation([
  idParam(),
  body('student_id').optional().isUUID().withMessage('student_id must be a valid UUID'),
  body('class_id').optional().isUUID().withMessage('class_id must be a valid UUID'),
  body('date').optional().isISO8601().withMessage('date must be a valid date'),
  body('status').optional().isIn(['present', 'absent', 'late']).withMessage('status must be present, absent, or late'),
  optionalUuidBody('marked_by')
]);
