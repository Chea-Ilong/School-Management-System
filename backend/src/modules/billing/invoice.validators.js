import { body } from 'express-validator';
import { withValidation } from '../../shared/validation/rules.js';

export const invoiceCreateRules = withValidation([
  body('user_id').isUUID().withMessage('user_id must be a valid UUID'),
  body('title').isString().trim().notEmpty().withMessage('title is required'),
  body('amount').isFloat({ gt: 0 }).withMessage('amount must be positive'),
  body('due_date').matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('due_date must use YYYY-MM-DD'),
  body('description').optional().isString().trim().notEmpty().withMessage('description must be a non-empty string'),
  body('status').optional().isIn(['pending', 'paid', 'cancelled', 'overdue']).withMessage('status must be pending, paid, cancelled, or overdue')
]);
