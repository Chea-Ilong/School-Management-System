import { validationResult } from 'express-validator';

export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  return res.status(400).json({
    success: false,
    message: 'Validation failed',
    data: result.array().map((item) => ({
      field: item.path,
      message: item.msg
    }))
  });
};
