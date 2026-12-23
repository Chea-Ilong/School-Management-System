import { body, param } from 'express-validator';
import { validate } from '../middlewares/validate.middleware.js';

export const withValidation = (rules) => [...rules, validate];

export const idParam = (field = 'id') =>
  param(field).isUUID().withMessage(`${field} must be a valid UUID`);

export const optionalUuidBody = (field) =>
  body(field)
    .optional({ values: 'falsy' })
    .isUUID()
    .withMessage(`${field} must be a valid UUID`);

export const optionalStringBody = (field, max = 500) =>
  body(field)
    .optional({ values: 'null' })
    .isString()
    .trim()
    .isLength({ max })
    .withMessage(`${field} must be a string with at most ${max} characters`);

export const entityIdRules = withValidation([idParam()]);

export const studentTranscriptRules = withValidation([idParam('studentId')]);
