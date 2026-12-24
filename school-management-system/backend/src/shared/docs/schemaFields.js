export const genericId = {
  type: 'string',
  format: 'uuid',
  example: '11111111-1111-4111-8111-111111111111'
};

export const dateField = { type: 'string', format: 'date', example: '2026-03-31' };
export const dateTimeField = { type: 'string', format: 'date-time', example: '2026-03-31T10:00:00.000Z' };

export const roleEnum = ['admin', 'teacher', 'student', 'parent'];

// Role lists for operation entries.
export const ADMIN = ['admin'];
export const TEACHER = ['teacher'];
export const STUDENT = ['student'];
export const STAFF = ['admin', 'teacher'];
export const SCHOOL = ['admin', 'teacher', 'student'];
export const PORTAL = ['admin', 'parent'];
export const EVERYONE = roleEnum;

export const targetRoleEnum = ['admin', 'teacher', 'student'];
