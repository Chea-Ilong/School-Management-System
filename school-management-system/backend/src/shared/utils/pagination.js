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

// _base.model.getAll returns a bare array without page+limit, but a { rows, meta }
// envelope with them. Controllers that post-process the result (attaching files,
// hydrating, filtering) must go through this or they call .map on the envelope and 500.
export const isPaginatedResult = (result) =>
  Boolean(result) && !Array.isArray(result) && Array.isArray(result.rows);

export const mapPaginatedRows = async (result, transform) => {
  if (isPaginatedResult(result)) {
    return { ...result, rows: await transform(result.rows) };
  }
  return transform(Array.isArray(result) ? result : []);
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