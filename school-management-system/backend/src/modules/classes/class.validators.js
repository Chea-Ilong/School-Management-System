import { body } from 'express-validator';
import { withValidation, idParam, optionalUuidBody, optionalStringBody } from '../../shared/validation/rules.js';

export const classCreateRules = withValidation([
  body('class_name').isString().trim().notEmpty().withMessage('class_name is required'),
  optionalStringBody('grade_level', 50),
  optionalStringBody('section', 50),
  body('academic_year').isString().trim().notEmpty().withMessage('academic_year is required'),
  optionalUuidBody('homeroom_teacher_id')
]);

export const classUpdateRules = withValidation([
  idParam(),
  body('class_name').optional().isString().trim().notEmpty().withMessage('class_name is required'),
  optionalStringBody('grade_level', 50),
  optionalStringBody('section', 50),
  body('academic_year').optional().isString().trim().notEmpty().withMessage('academic_year is required'),
  optionalUuidBody('homeroom_teacher_id')
]);
