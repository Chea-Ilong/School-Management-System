// users.full_name is the only name column in the schema, so avatar initials are
// derived from it rather than from separate first/last name fields.
export const toInitials = (name?: string | null): string =>
  (name || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
