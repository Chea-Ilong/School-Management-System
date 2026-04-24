import { auditLogService } from '../services/auditLog.service.js';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const EXCLUDED_PATHS = ['/api/health', '/api/openapi.json', '/api/docs'];

const toResource = (path) => {
  const [resource] = String(path || '').replace(/^\/api\/?/, '').split('/');
  return resource || 'unknown';
};

export const auditMiddleware = (req, res, next) => {
  if (process.env.NODE_ENV === 'test') {
    return next();
  }

  const method = req.method.toUpperCase();
  if (!MUTATION_METHODS.has(method) || !req.path.startsWith('/api/')) {
    return next();
  }

  if (EXCLUDED_PATHS.some((path) => req.path.startsWith(path))) {
    return next();
  }

  const startedAt = Date.now();

  res.on('finish', () => {
    const actor = req.appUser || {};
    const statusCode = res.statusCode;
    const success = statusCode >= 200 && statusCode < 400;

    const payload = {
      actor_user_id: actor.id || null,
      actor_role: actor.role || null,
      action: method,
      resource: toResource(req.path),
      resource_id: req.params?.id || req.params?.studentId || req.params?.teacherId || req.params?.parentId || null,
      path: req.originalUrl || req.path,
      status_code: statusCode,
      success,
      ip_address: req.ip || null,
      user_agent: req.get('user-agent') || null,
      metadata: {
        duration_ms: Date.now() - startedAt,
        params: req.params || {},
        query: req.query || {},
        body: req.body || {}
      }
    };

    auditLogService.log(payload).catch((error) => {
      console.error('Audit log write failed:', error?.message || error);
    });
  });

  return next();
};
