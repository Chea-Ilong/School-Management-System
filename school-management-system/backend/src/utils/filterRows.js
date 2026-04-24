export const filterRows = (rows, filters = {}) => {
  const entries = Object.entries(filters).filter(([, value]) => value !== undefined && value !== null && value !== '');
  if (!entries.length) return rows;

  return rows.filter((row) =>
    entries.every(([key, value]) => {
      const rowValue = row[key];
      return String(rowValue) === String(value);
    })
  );
};
