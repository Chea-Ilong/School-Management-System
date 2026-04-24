import { supabaseAdmin } from '../config/supabaseClient.js';
import { env } from '../config/env.js';

const APP_USER_CACHE_TTL_MS = 60_000;
const APP_USER_CACHE_MAX_SIZE = 5_000;
const appUserCache = new Map();

const shouldUseAppUserCache = () => env.nodeEnv !== 'test';

const getCachedAppUser = (authUserId) => {
  if (!shouldUseAppUserCache()) {
    return null;
  }

  const cached = appUserCache.get(authUserId);
  if (!cached) {
    return null;
  }

  if (cached.expiresAt <= Date.now()) {
    appUserCache.delete(authUserId);
    return null;
  }

  return cached.value;
};

const setCachedAppUser = (authUserId, appUser) => {
  if (!shouldUseAppUserCache()) {
    return;
  }

  if (appUserCache.size >= APP_USER_CACHE_MAX_SIZE) {
    const oldestKey = appUserCache.keys().next().value;
    if (oldestKey) {
      appUserCache.delete(oldestKey);
    }
  }

  appUserCache.set(authUserId, {
    value: appUser,
    expiresAt: Date.now() + APP_USER_CACHE_TTL_MS
  });
};

export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ success: false, message: 'Missing or invalid bearer token' });
    }

    const { data: authData, error: authError } = await supabaseAdmin.auth.getUser(token);
    const isTimeout =
      authError?.cause?.code === 'UND_ERR_CONNECT_TIMEOUT' ||
      authError?.code === 'UND_ERR_CONNECT_TIMEOUT' ||
      String(authError?.message || '').toLowerCase().includes('fetch failed') ||
      String(authError?.message || '').toLowerCase().includes('connect timeout');

    if (isTimeout) {
      return res.status(503).json({
        success: false,
        message: 'Auth service timeout while validating token. Please retry.'
      });
    }

    if (authError || !authData?.user) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }

    const authUser = authData.user;

    let appUser = getCachedAppUser(authUser.id);

    if (!appUser) {
      const { data, error: appUserError } = await supabaseAdmin
        .from('users')
        .select('*')
        .eq('auth_user_id', authUser.id)
        .single();

      if (appUserError || !data) {
        return res.status(403).json({ success: false, message: 'Application user profile not found' });
      }

      appUser = data;
      setCachedAppUser(authUser.id, appUser);
    }

    req.authUser = authUser;
    req.appUser = appUser;
    next();
  } catch (error) {
    next(error);
  }
};
