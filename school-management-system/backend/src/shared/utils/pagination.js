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

// Pages a list assembled in memory, answering in the same shapes as _base.model.getAll:
// the bare array unless both page and limit are given.
export const paginateRows = (rows, filters = {}) => {
  const page = Number.parseInt(filters.page, 10);
  const requestedLimit = Number.parseInt(filters.limit, 10);
  if (!(page > 0 && requestedLimit > 0)) return rows;

  const limit = Math.min(requestedLimit, MAX_LIMIT);
  return {
    rows: rows.slice((page - 1) * limit, page * limit),
    meta: { page, limit, total: rows.length, totalPages: Math.max(1, Math.ceil(rows.length / limit)) }
  };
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

// Envelope used by the offset-paginated lists that return rows under `data`.
export const toOffsetPage = ({ data, count }, { offset, limit }) => ({
  data,
  count,
  page: Math.floor(offset / limit) + 1,
  limit
});

// Same envelope plus the created_at cursor for the next request.
export const toCursorPage = (result, pagination) => ({
  ...toOffsetPage(result, pagination),
  nextCursor: result.data.length > 0 ? result.data[result.data.length - 1].created_at : null
});
