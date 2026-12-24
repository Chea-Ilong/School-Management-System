import test from 'node:test';
import assert from 'node:assert/strict';
import { HttpError, normalizeError } from '../src/shared/utils/httpError.js';

test('normalizeError returns HttpError instances unchanged', () => {
  const error = new HttpError(403, 'Forbidden');
  assert.equal(normalizeError(error), error);
});

test('normalizeError maps duplicate-key database errors to 409', () => {
  const normalized = normalizeError({ code: '23505' });
  assert.equal(normalized.statusCode, 409);
  assert.match(normalized.message, /unique value/i);
});

test('normalizeError maps missing row errors to 404', () => {
  const normalized = normalizeError({ code: 'PGRST116' });
  assert.equal(normalized.statusCode, 404);
});

test('normalizeError maps missing schema cache tables to 503 with migration guidance', () => {
  const normalized = normalizeError({
    code: 'PGRST205',
    message: "Could not find the table 'public.submissions' in the schema cache"
  });

  assert.equal(normalized.statusCode, 503);
  assert.match(normalized.message, /schema is out of date/i);
});
