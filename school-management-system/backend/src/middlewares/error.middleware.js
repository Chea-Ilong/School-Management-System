import { normalizeError } from '../utils/httpError.js';

export const notFound = (req, res) => {
  return res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, _next) => {
  const normalized = normalizeError(err);
  const statusCode = normalized.statusCode || 500;
  const message = normalized.message || 'Internal server error';

  if (process.env.NODE_ENV !== 'production') {
    return res.status(statusCode).json({
      success: false,
      message,
      data: normalized.data || null,
      stack: err.stack
    });
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...(normalized.data ? { data: normalized.data } : {})
  });
};
