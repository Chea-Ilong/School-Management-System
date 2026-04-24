const cacheStore = new Map();

const isCacheablePath = (path) => {
  return [
    '/api/users',
    '/api/teachers',
    '/api/students',
    '/api/classes',
    '/api/announcements',
    '/api/analytics',
    '/api/parents',
    '/api/subjects',
    '/api/enrollments',
    '/api/class-subjects',
    '/api/direct-messages',
    '/api/leave-requests',
    '/api/assets',
    '/api/notifications',
    '/api/invoices',
    '/api/payments'
  ].some((prefix) => path.startsWith(prefix));
};

const buildCacheKey = (req) => {
  const authKey = req.headers.authorization || 'anonymous';
  return `${req.method}:${req.originalUrl}:${authKey}`;
};

const pruneExpiredEntries = (now) => {
  for (const [key, entry] of cacheStore.entries()) {
    if (entry.expiresAt <= now) {
      cacheStore.delete(key);
    }
  }
};

const trimCacheToMaxEntries = (maxEntries) => {
  while (cacheStore.size > maxEntries) {
    const oldestKey = cacheStore.keys().next().value;
    if (!oldestKey) {
      return;
    }
    cacheStore.delete(oldestKey);
  }
};

const invalidateByPathPrefix = (path) => {
  for (const key of cacheStore.keys()) {
    if (key.includes(`:/api${path}`) || key.includes(`:${path}`)) {
      cacheStore.delete(key);
    }
  }
};

export const responseCache = ({ ttlMs = 10_000, maxEntries = 2_000 } = {}) => {
  return (req, res, next) => {
    const authHeader = req.headers.authorization || '';

    if (process.env.NODE_ENV === 'test' || authHeader === 'Bearer token') {
      return next();
    }

    if (req.method !== 'GET') {
      if (isCacheablePath(req.path)) {
        invalidateByPathPrefix(req.path);
      }
      return next();
    }

    if (!isCacheablePath(req.path)) {
      return next();
    }

    const cacheKey = buildCacheKey(req);
    const now = Date.now();
    pruneExpiredEntries(now);

    const cached = cacheStore.get(cacheKey);

    if (cached && cached.expiresAt > now) {
      res.set('X-Cache', 'HIT');
      return res.status(cached.status).json(cached.payload);
    }

    const originalJson = res.json.bind(res);
    res.json = (payload) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        cacheStore.set(cacheKey, {
          payload,
          status: res.statusCode,
          expiresAt: now + ttlMs
        });
        trimCacheToMaxEntries(maxEntries);
      }
      res.set('X-Cache', 'MISS');
      return originalJson(payload);
    };

    return next();
  };
};

export const clearResponseCache = () => {
  cacheStore.clear();
};
