import { body } from 'express-validator';
import { withValidation } from '../../shared/validation/rules.js';

export const authLoginRules = withValidation([
  body('email').isEmail().withMessage('email must be a valid email address'),
  body('password').isString().trim().notEmpty().withMessage('password is required')
]);
