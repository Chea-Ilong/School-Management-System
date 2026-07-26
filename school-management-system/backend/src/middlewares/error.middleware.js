import { normalizeError } from '../utils/httpError.js';

export const notFound = (req, res) => {
  return res.status(404).json({ success: false, message: `Route not found: ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, _next) => {
  const normalized = normalizeError(err);
  const statusCode = normalized.statusCode || 500;
  const message = normalized.message || 'Internal server error';

  // Opt-in rather than opt-out: NODE_ENV is absent from .env.example and the deploy
  // docs, so `!== 'production'` leaked stack traces from any deployment that simply
  // never set it.
  const exposeInternals = process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test';

  if (exposeInternals) {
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
