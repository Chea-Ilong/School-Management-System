import { body } from 'express-validator';
import { withValidation, idParam, optionalStringBody } from '../../shared/validation/rules.js';

export const parentCreateRules = withValidation([body('user_id').isUUID().withMessage('user_id must be a valid UUID'), optionalStringBody('phone', 50), optionalStringBody('address', 300)]);

export const studentParentLinkRules = withValidation([idParam('parentId'), idParam('studentId'), optionalStringBody('relationship_type', 50)]);
