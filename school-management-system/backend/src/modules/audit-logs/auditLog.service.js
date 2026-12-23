import { auditLogModel } from './auditLog.model.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'access_token',
  'refresh_token',
  'authorization'
]);

const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }

  if (value && typeof value === 'object') {
    return Object.entries(value).reduce((acc, [key, child]) => {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        acc[key] = '[REDACTED]';
      } else {
        acc[key] = sanitizeValue(child);
      }
      return acc;
    }, {});
  }

  return value;
};

export const auditLogService = {
  async log(entry) {
    await auditLogModel.create({
      ...entry,
      metadata: sanitizeValue(entry.metadata || {})
    });
  }
};
