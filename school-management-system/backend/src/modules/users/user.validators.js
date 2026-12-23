import { body } from 'express-validator';
import { withValidation, idParam } from '../../shared/validation/rules.js';

export const userUpdateRules = withValidation([
  idParam(),
  body('auth_user_id').optional().isUUID().withMessage('auth_user_id must be a valid UUID'),
  body('full_name').optional().isString().trim().notEmpty().withMessage('full_name is required'),
  body('email').optional().isEmail().withMessage('email must be a valid email address'),
  body('password')
    .optional()
    .isString()
    .isLength({ min: 8 })
    .withMessage('password must be at least 8 characters'),
  body('role')
    .optional()
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('role must be admin, teacher, student, or parent')
]);

export const userCreateRules = withValidation([
  body('full_name').isString().trim().notEmpty().withMessage('full_name is required'),
  body('email').isEmail().withMessage('email must be a valid email address'),
  body('password')
    .isString()
    .isLength({ min: 8 })
    .withMessage('password must be at least 8 characters'),
  body('role')
    .isIn(['admin', 'teacher', 'student', 'parent'])
    .withMessage('role must be admin, teacher, student, or parent')
]);
