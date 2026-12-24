export class HttpError extends Error {
  constructor(statusCode, message, data = null) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.data = data;
  }
}

export const createHttpError = (statusCode, message, data = null) => new HttpError(statusCode, message, data);

// For models whose callers report a failed query as a 400 with the database message,
// instead of letting normalizeError map the raw code.
export const assertQuerySucceeded = (error) => {
  if (error) throw new HttpError(400, error.message);
};

export const normalizeError = (error) => {
  if (error instanceof HttpError) return error;

  const code = error?.code;

  if (code === 'PGRST116') {
    return createHttpError(404, 'Resource not found');
  }

  if (code === 'PGRST205' || String(error?.message || '').toLowerCase().includes('schema cache')) {
    return createHttpError(
      503,
      'Database schema is out of date. Apply the latest backend/db/schema.sql changes and restart the backend.'
    );
  }

  if (code === '23505') {
    return createHttpError(409, 'A record with the same unique value already exists');
  }

  if (code === '23503') {
    return createHttpError(400, 'A related record was not found');
  }

  if (code === '22P02') {
    return createHttpError(400, 'One of the provided values is invalid');
  }

  if (code === '23514') {
    return createHttpError(400, 'One of the provided values is not allowed');
  }

  return createHttpError(500, error?.message || 'Internal server error');
};
