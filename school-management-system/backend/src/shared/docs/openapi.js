import listEndpoints from 'express-list-endpoints';
import { mergeDocs } from './moduleDocs.js';

// "<METHOD> <openapi path>" -> what that route accepts, returns and who may call it.
// Everything below is derived from these entries; see doc/platform.module.md for the
// fields an entry takes. test/openapi.test.js fails when a route has no entry.
const OPERATIONS = mergeDocs('operations');
const EXAMPLES = mergeDocs('examples');
const REQUEST_EXAMPLES = mergeDocs('requestExamples');
const TAG_DESCRIPTIONS = mergeDocs('tagDescriptions');
const SCHEMAS = mergeDocs('schemas');

const API_DESCRIPTION = `REST API for the School Management System.

**Getting started**
1. Start the backend with \`npm run dev\` and open \`/api/docs\`.
2. Run \`POST /api/auth/login\` with a seeded account, for example \`admin@school.local\` / \`Admin123!\`.
3. Copy \`data.token\`, click **Authorize**, and paste the raw token. Swagger UI adds the \`Bearer \` prefix itself, so pasting it too gives a 401 on every route.

**Responses**
- Success: \`{ success: true, data, message? }\`.
- Error: \`{ success: false, message, data? }\`. Validation failures list the fields in \`data\` as \`[{ field, message }]\`.
- Rate limiting (429) answers with plain text, not JSON.

**Lists come in several shapes**, always inside \`data\`; each operation shows its own.
- Most resources return a bare array, or \`{ rows, meta }\` when **both** \`page\` and \`limit\` are sent.
- Invoices, payments, direct messages, notifications and assets always return a page object with the rows in a nested \`data\`.
- Audit logs always return \`{ rows, meta }\`.

**Access.** Each operation names the roles allowed through, then any row-level limit. A role outside the list gets a 403.`;

const PATH_PARAMETER_DESCRIPTIONS = {
  id: 'Record id.',
  studentId: 'Student profile id (`students.id`, not the user id).',
  parentId: 'Parent profile id (`parents.id`, not the user id).',
  userId: 'User id of the other person in the conversation.'
};

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const jsonContent = (schema, extra = {}) => ({ 'application/json': { schema, ...extra } });

const toOpenApiPath = (expressPath) => expressPath.replace(/:([A-Za-z0-9_]+)/g, '{$1}');

const toTag = (path) =>
  path
    .split('/')[2]
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const buildOperationId = (method, path) =>
  method +
  path
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');

const describeRoles = (roles) => {
  const names = roles.map((role, index) => (index === 0 ? role.charAt(0).toUpperCase() + role.slice(1) : role));
  if (names.length === 1) return `${names[0]} only.`;
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}.`;
};

const describeAccess = ({ isPublic, roles, scope }) => {
  const who = isPublic ? 'Public, no token needed.' : describeRoles(roles);
  return `**Access:** ${[who, scope].filter(Boolean).join(' ')}`;
};

// --- query parameters ---------------------------------------------------------------

const queryParam = (name, schema, description) => ({ name, in: 'query', required: false, schema, description });

const pageParam = queryParam('page', { type: 'integer', minimum: 1, default: 1 }, 'Page number.');
const limitParam = queryParam(
  'limit',
  { type: 'integer', minimum: 1, maximum: 100, default: 20 },
  'Rows per page. Values above 100 are lowered to 100.'
);
const cursorParam = queryParam(
  'cursor',
  { type: 'string', format: 'date-time' },
  'Return rows created before this time. Pass the previous `nextCursor` and leave `page` out.'
);
const sortOrderParam = queryParam('sortOrder', { type: 'string', enum: ['asc', 'desc'], default: 'desc' }, 'Sort direction.');

// How each list kind pages, and the shape it answers with.
const LISTS = {
  array: {
    params: () => [],
    schema: (rows) => rows,
    examples: (rows) => ({ rows })
  },
  // createCrudModel.getAll for every caller.
  paged: {
    params: () => optionalPagingParams(''),
    schema: (rows) => ({ oneOf: [rows, rowsPage(rows)] }),
    examples: (rows) => ({ 'without page and limit': rows, 'with page and limit': rowsPageExample(rows) })
  },
  // createCrudModel.getAll for admins; other roles get their scoped rows as an array.
  adminPaged: {
    params: () => optionalPagingParams(' Admin only: other roles always receive every row they may see.'),
    schema: (rows) => ({ oneOf: [rows, rowsPage(rows)] }),
    examples: (rows) => ({ 'without page and limit': rows, 'with page and limit (admin)': rowsPageExample(rows) })
  },
  rows: {
    params: () => [pageParam, limitParam],
    schema: (rows) => rowsPage(rows),
    examples: (rows) => ({ page: rowsPageExample(rows) })
  },
  offset: {
    params: () => [pageParam, limitParam],
    schema: (rows) => dataPage(rows, ['page', 'limit']),
    examples: (rows) => ({ page: { data: rows, count: 1, page: 1, limit: 20 } })
  },
  cursor: {
    params: () => [pageParam, limitParam, cursorParam],
    schema: (rows) => dataPage(rows, ['page', 'limit', 'nextCursor']),
    examples: (rows) => ({ page: { data: rows, count: 1, page: 1, limit: 20, nextCursor: '2026-03-31T10:00:00.000Z' } })
  },
  cursorOnly: {
    params: () => [pageParam, limitParam, cursorParam],
    schema: (rows) => dataPage(rows, ['nextCursor']),
    examples: (rows) => ({ page: { data: rows, count: 1, nextCursor: '2026-03-31T10:00:00.000Z' } })
  }
};

function optionalPagingParams(suffix) {
  return [
    queryParam('page', { type: 'integer', minimum: 1 }, `Page number. Only applies together with \`limit\`.${suffix}`),
    queryParam(
      'limit',
      { type: 'integer', minimum: 1, maximum: 100 },
      `Rows per page. Only applies together with \`page\`.${suffix}`
    ),
    queryParam('sortBy', { type: 'string' }, `Column to sort by. Defaults to newest first.${suffix}`),
    { ...sortOrderParam, description: `Sort direction.${suffix}` }
  ];
}

function rowsPage(rows) {
  return { type: 'object', required: ['rows', 'meta'], properties: { rows, meta: ref('PageMeta') } };
}

function rowsPageExample(rows) {
  return { rows, meta: { page: 1, limit: 20, total: 1, totalPages: 1 } };
}

function dataPage(rows, extraFields) {
  const fields = {
    data: rows,
    count: { type: 'integer', description: 'Total matching rows.', example: 1 },
    page: { type: 'integer', example: 1 },
    limit: { type: 'integer', example: 20 },
    nextCursor: { type: 'string', format: 'date-time', nullable: true, description: '`created_at` of the last row, or null on an empty page.' }
  };
  const names = ['data', 'count', ...extraFields];
  return { type: 'object', required: names, properties: Object.fromEntries(names.map((name) => [name, fields[name]])) };
}

const getProperties = (schemaName) => {
  const schema = SCHEMAS[schemaName] ?? {};
  const inherited = (schema.allOf ?? []).map((part) =>
    part.$ref ? getProperties(part.$ref.split('/').at(-1)) : part.properties
  );
  return Object.assign({}, ...inherited, schema.properties);
};

// A filter is an exact match on a column of the returned row, so its type comes from there.
const buildFilterParams = ({ returns, filters = [] }) => {
  const properties = getProperties(returns);
  return filters.map((name) => {
    const { type, format, enum: values } = properties[name];
    return queryParam(
      name,
      { type, ...(format ? { format } : {}), ...(values ? { enum: values } : {}) },
      `Only rows whose \`${name}\` equals this value.`
    );
  });
};

const buildParameters = (path, operation) => {
  const pathParams = [...path.matchAll(/\{(\w+)\}/g)].map(([, name]) => ({
    name,
    in: 'path',
    required: true,
    schema: { type: 'string', format: 'uuid' },
    description: PATH_PARAMETER_DESCRIPTIONS[name] ?? name
  }));

  const sortParams = operation.sortBy
    ? [queryParam('sortBy', { type: 'string', enum: operation.sortBy, default: operation.sortBy[0] }, 'Column to sort by.'), sortOrderParam]
    : [];

  return [
    ...pathParams,
    ...buildFilterParams(operation),
    ...(operation.query ?? []),
    ...(operation.list ? LISTS[operation.list].params() : []),
    ...sortParams
  ];
};

// --- bodies -------------------------------------------------------------------------

const buildRequestBody = ({ body, multipart, bodyOptional }) => {
  if (!body) return null;

  const withExample = (name) => ({
    schema: ref(name),
    ...(REQUEST_EXAMPLES[name] ? { example: REQUEST_EXAMPLES[name] } : {})
  });

  return {
    required: !bodyOptional,
    content: {
      'application/json': withExample(body),
      ...(multipart ? { 'multipart/form-data': withExample(multipart) } : {})
    }
  };
};

const buildSuccessContent = ({ returns, list, example }) => {
  const envelope = (data) => ({
    allOf: [ref('ApiSuccess'), { type: 'object', properties: { data } }]
  });
  const wrap = (data) => ({ success: true, data });

  if (returns === null) {
    return jsonContent(envelope({ nullable: true, description: 'Always null.' }), { example: wrap(null) });
  }

  const item = example ?? EXAMPLES[returns];
  if (!list) return jsonContent(envelope(ref(returns)), { example: wrap(item) });

  const { schema, examples } = LISTS[list];
  const named = Object.entries(examples([item])).map(([name, data]) => [name, { value: wrap(data) }]);
  return jsonContent(envelope(schema({ type: 'array', items: ref(returns) })), { examples: Object.fromEntries(named) });
};

const STATUS_DESCRIPTIONS = { 200: 'Success', 201: 'Created' };

const buildResponses = (method, path, operation) => {
  const { isPublic, body, status = method === 'post' ? { 201: 'Created' } : { 200: 'Success' } } = operation;
  const statuses = typeof status === 'number' ? { [status]: STATUS_DESCRIPTIONS[status] } : status;
  const takesInput = body || path.includes('{') || operation.list || operation.query;

  // Served as the bare document rather than in the usual envelope.
  const content = operation.raw ? jsonContent({ type: 'object' }) : buildSuccessContent(operation);
  const error = (name) => ({ $ref: `#/components/responses/${name}` });

  return {
    ...Object.fromEntries(Object.entries(statuses).map(([code, description]) => [code, { description, content }])),
    ...(takesInput ? { 400: error('BadRequest') } : {}),
    ...(isPublic ? {} : { 401: error('Unauthorized'), 403: error('Forbidden') }),
    ...(path.includes('{') ? { 404: error('NotFound') } : {}),
    ...(operation.conflict ? { 409: { ...RESPONSES.Conflict, description: operation.conflict } } : {}),
    ...(operation.errors ?? {}),
    429: error('TooManyRequests'),
    500: error('ServerError'),
    ...(isPublic ? {} : { 503: error('ServiceUnavailable') })
  };
};

const errorResponse = (description, message, data) => ({
  description,
  content: jsonContent(ref('ApiError'), { example: { success: false, message, ...(data ? { data } : {}) } })
});

const RESPONSES = {
  BadRequest: errorResponse('Invalid input', 'Validation failed', [{ field: 'id', message: 'id must be a valid UUID' }]),
  Unauthorized: errorResponse('Missing, malformed or expired token', 'Invalid token'),
  Forbidden: errorResponse('The role is not allowed, or the record is outside what the caller may see', 'Insufficient role permissions'),
  NotFound: errorResponse('No such record, or the caller has no matching profile', 'Resource not found'),
  Conflict: errorResponse('Unique value already in use', 'A record with the same unique value already exists'),
  TooManyRequests: {
    description: 'Rate limit exceeded. Plain text, not JSON.',
    content: {
      'text/html': {
        schema: { type: 'string', example: 'Too many requests from this IP, please try again after 15 minutes' }
      }
    }
  },
  ServerError: errorResponse('Unexpected error', 'Internal server error'),
  ServiceUnavailable: errorResponse('The auth service or database is unavailable. Safe to retry.', 'Auth service timeout')
};

// --- document -----------------------------------------------------------------------

const buildOperation = (method, path) => {
  const key = `${method.toUpperCase()} ${path}`;
  const operation = OPERATIONS[key];
  // Keep the docs page working while a new route has no entry yet; the test reports it.
  if (!operation) return { tags: [toTag(path)], summary: `${key} (undocumented)`, responses: { 200: { description: 'Success' } } };

  const requestBody = buildRequestBody(operation);
  return {
    tags: [toTag(path)],
    operationId: buildOperationId(method, path),
    summary: operation.summary,
    description: [operation.notes, describeAccess(operation)].filter(Boolean).join('\n\n'),
    parameters: buildParameters(path, operation),
    ...(requestBody ? { requestBody } : {}),
    responses: buildResponses(method, path, operation),
    ...(operation.isPublic ? {} : { security: [{ bearerAuth: [] }] })
  };
};

export function generateOpenApiSpec(app) {
  const paths = {};

  for (const endpoint of listEndpoints(app)) {
    if (!endpoint.path.startsWith('/api') || endpoint.path.startsWith('/api/docs')) continue;

    const path = toOpenApiPath(endpoint.path);
    paths[path] ??= {};
    for (const verb of endpoint.methods) {
      if (verb === 'HEAD' || verb === 'OPTIONS') continue;
      paths[path][verb.toLowerCase()] = buildOperation(verb.toLowerCase(), path);
    }
  }

  const tags = [...new Set(Object.keys(paths).map(toTag))].sort((a, b) => a.localeCompare(b));

  return {
    openapi: '3.0.3',
    info: { title: 'School Management System API', version: '1.0.0', description: API_DESCRIPTION },
    // Relative first: it resolves to whichever host is serving these docs, so
    // "Try it out" works on staging/production and over LAN. The absolute
    // localhost entry stays available for tooling that needs a full URL.
    servers: [
      { url: '/', description: 'Current host' },
      { url: 'http://localhost:5000', description: 'Local development server' }
    ],
    tags: tags.map((name) => ({ name, description: TAG_DESCRIPTIONS[name] })),
    components: {
      securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      responses: RESPONSES,
      schemas: SCHEMAS
    },
    paths
  };
}
