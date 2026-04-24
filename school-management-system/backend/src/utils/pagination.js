const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const SORT_PATTERN = /^[a-z_]+$/i;

const sanitizeSortBy = (value, fallback, allowedSortBy) => {
  if (typeof value !== 'string' || !SORT_PATTERN.test(value)) {
    return fallback;
  }

  if (Array.isArray(allowedSortBy) && allowedSortBy.length > 0 && !allowedSortBy.includes(value)) {
    return fallback;
  }

  return value;
};

export const getPagination = (req, options = {}) => {
  const { defaultSortBy = 'created_at', allowedSortBy = null, defaultLimit = DEFAULT_LIMIT } = options;
  const page = parseInt(req.query.page, 10) > 0 ? parseInt(req.query.page, 10) : 1;
  const requestedLimit = parseInt(req.query.limit, 10) > 0 ? parseInt(req.query.limit, 10) : defaultLimit;
  const limit = Math.min(requestedLimit, MAX_LIMIT);
  const cursor = req.query.cursor || null;
  const sortBy = sanitizeSortBy(req.query.sortBy || defaultSortBy, defaultSortBy, allowedSortBy);
  const sortOrder = (req.query.sortOrder || 'desc').toLowerCase() === 'asc' ? 'asc' : 'desc';

  return {
    page,
    limit,
    offset: (page - 1) * limit,
    cursor,
    sortBy,
    sortOrder
  };
};