// Mirrors RESERVED_FILTER_KEYS in models/_base.model.js. Without this, a role-scoped
// list handler treats ?page=1 as a column predicate, finds no row with a `page`
// property, and returns [] with HTTP 200 — silent data loss on a routine request.
const RESERVED_FILTER_KEYS = new Set(['page', 'limit', 'sortBy', 'sortOrder', 'cursor', 'q']);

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
