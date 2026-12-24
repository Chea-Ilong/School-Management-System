// Query parameters that are never column filters. Without this, a list handler treats
// ?page=1 as a column predicate and returns nothing, or fails on an unknown column.
export const RESERVED_FILTER_KEYS = new Set(['page', 'limit', 'sortBy', 'sortOrder', 'cursor', 'q']);

export const filterRows = (rows, filters = {}) => {
  const entries = Object.entries(filters).filter(
    ([key, value]) => !RESERVED_FILTER_KEYS.has(key) && value !== undefined && value !== null && value !== ''
  );
  if (!entries.length) return rows;

  return rows.filter((row) =>
    entries.every(([key, value]) => {
      const rowValue = row[key];
      return String(rowValue) === String(value);
    })
  );
};
