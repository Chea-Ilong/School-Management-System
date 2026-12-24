import { body } from 'express-validator';
import { withValidation, idParam, optionalStringBody } from '../../shared/validation/rules.js';

export const timetableEntryCreateRules = withValidation([
  body('class_subject_id').isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('day_of_week').isInt({ min: 1, max: 7 }).withMessage('day_of_week must be between 1 and 7'),
  body('start_time').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('start_time must be a valid time'),
  body('end_time').matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('end_time must be a valid time'),
  optionalStringBody('room', 120),
  optionalStringBody('period_label', 120),
  body().custom((payload) => {
    if (payload.start_time && payload.end_time && payload.start_time >= payload.end_time) {
      throw new Error('end_time must be later than start_time');
    }

    return true;
  })
]);

export const timetableEntryUpdateRules = withValidation([
  idParam(),
  body('class_subject_id').optional().isUUID().withMessage('class_subject_id must be a valid UUID'),
  body('day_of_week').optional().isInt({ min: 1, max: 7 }).withMessage('day_of_week must be between 1 and 7'),
  body('start_time').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('start_time must be a valid time'),
  body('end_time').optional().matches(/^\d{2}:\d{2}(:\d{2})?$/).withMessage('end_time must be a valid time'),
  optionalStringBody('room', 120),
  optionalStringBody('period_label', 120),
  body().custom((payload) => {
    if (payload.start_time && payload.end_time && payload.start_time >= payload.end_time) {
      throw new Error('end_time must be later than start_time');
    }

    return true;
  })
]);
