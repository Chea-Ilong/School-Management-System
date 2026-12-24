import { body } from 'express-validator';
import { withValidation, optionalUuidBody } from '../../shared/validation/rules.js';

export const leaveRequestCreateRules = withValidation([
  optionalUuidBody('user_id'),
  optionalUuidBody('student_id'),
  body('start_date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('start_date must use YYYY-MM-DD'),
  body('end_date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('end_date must use YYYY-MM-DD'),
  body('reason').isString().trim().isLength({ min: 5 }).withMessage('reason must be at least 5 characters'),
  body('doctor_note_url').optional().isURL().withMessage('doctor_note_url must be a valid URL'),
  body('status').optional().isIn(['pending', 'approved', 'rejected']).withMessage('status must be pending, approved, or rejected')
]);
