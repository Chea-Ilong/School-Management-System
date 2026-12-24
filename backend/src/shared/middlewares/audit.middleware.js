import { auditLogService } from '../../modules/audit-logs/auditLog.service.js';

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

  // Captured now, not in the finish handler: by then Express has stripped the router
  // mount prefix from req.url (it only restores it when the router calls next(), which
  // a handler that ends the response never does), so req.path reads '/<id>' and every
  // successful mutation was logged with resource 'unknown'.
  const resource = toResource(req.path);
  const originalUrl = req.originalUrl || req.path;

  res.on('finish', () => {
    const actor = req.appUser || {};
    const statusCode = res.statusCode;
    const success = statusCode >= 200 && statusCode < 400;

    const payload = {
      actor_user_id: actor.id || null,
      actor_role: actor.role || null,
      action: method,
      resource,
      // req.params is only populated once a route layer matches, so this one stays
      // in the finish handler where the matched route's params are available.
      resource_id: req.params?.id || req.params?.studentId || req.params?.teacherId || req.params?.parentId || null,
      path: originalUrl,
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
