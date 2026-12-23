import listEndpoints from 'express-list-endpoints';
import { mergeDocs } from './moduleDocs.js';

const RESOURCE_SCHEMA_BY_SEGMENT = mergeDocs('resourceSchemas');
const REQUEST_SCHEMA_OVERRIDES = mergeDocs('requestSchemas');
const RESPONSE_SCHEMA_OVERRIDES = mergeDocs('responseSchemas');
const MULTIPART_REQUEST_SCHEMA_OVERRIDES = mergeDocs('multipartRequestSchemas');
const SCHEMA_EXAMPLES = mergeDocs('examples');
const REQUEST_EXAMPLES_BY_SCHEMA = mergeDocs('requestExamples');
const RESPONSE_EXAMPLES_BY_OPERATION = mergeDocs('responseExamples');
const TAG_DESCRIPTIONS = mergeDocs('tagDescriptions');
const SCHEMAS = mergeDocs('schemas');

// Exact method+path notes, consulted before ROLE_NOTES_BY_PREFIX. Prefix matching
// alone cannot distinguish a role-scoped read from an admin-only write on the same
// path, so any resource whose methods differ in role needs an entry there.
const ROLE_NOTES_BY_OPERATION = mergeDocs('roleNotesByOperation');

// Longest prefix first, so the most specific note wins whatever order modules load in.
const ROLE_NOTES_BY_PREFIX = Object.entries(mergeDocs('roleNotesByPrefix')).sort(
  ([a], [b]) => b.length - a.length
);

const NO_AUTH_PATHS = new Set([
  '/api/health',
  '/api/auth/login',
  '/api/openapi.json'
]);

const METHOD_WITH_BODY = new Set(['post', 'put', 'patch']);
const METHODS_WITH_OPTIONAL_BODY = new Set(['post']);

const DEV_DOC_DESCRIPTION = `Development documentation for the School Management backend.

Local workflow:
1. Start the backend with \`npm run dev\`.
2. Open \`/api/docs\`.
3. Run \`POST /api/auth/login\` with a seeded user.
4. Click **Authorize** and paste the raw token only — Swagger UI adds the \`Bearer \` prefix itself, so including it yields \`Bearer Bearer <token>\` and a 401 on every route.
5. Use **Try it out** to exercise routes.

Response envelope:
- Successful responses return \`{ success: true, data, message? }\`.
- Paginated list endpoints (those given both \`page\` and \`limit\`) nest the page inside \`data\` as \`{ rows, meta }\`; there is no top-level \`meta\`. Without both query params a list endpoint returns a bare array in \`data\`.
- Errors return \`{ success: false, message, data? }\`. Validation failures list the offending fields under \`data\` as \`[{ field, message }]\`; there is no \`errors\` field.

Development notes:
- Routes are discovered from the mounted Express app, so new route files appear here after they are mounted in \`src/app.js\`.
- Request bodies, examples, and schemas live beside each feature in \`src/modules/<feature>/*.openapi.js\`.
- Protected routes require Supabase JWT bearer auth unless explicitly marked public.`;

function toOpenApiPath(expressPath) {
  return expressPath.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
}

function getPathParameters(path) {
  const matches = path.match(/\{([A-Za-z0-9_]+)\}/g) ?? [];
  return matches.map((entry) => {
    const name = entry.slice(1, -1);
    return {
      name,
      in: 'path',
      required: true,
      schema: { type: 'string' },
      description: `Path parameter: ${name}`
    };
  });
}

function getTagFromPath(path) {
  const segments = path.split('/').filter(Boolean);
  if (segments.length < 2) {
    return 'system';
  }
  if (segments[0] === 'api') {
    return segments[1].replace(/-/g, ' ');
  }
  return segments[0].replace(/-/g, ' ');
}

function toTitleCase(value) {
  return value
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function toPascalCase(value) {
  return value
    .replace(/[{}]/g, '')
    .split(/[^A-Za-z0-9]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

function buildOperationId(method, openApiPath) {
  return `${method.toLowerCase()}${toPascalCase(openApiPath)}`;
}

function buildSuccessSchema(dataSchema) {
  return {
    allOf: [
      { $ref: '#/components/schemas/ApiSuccessBase' },
      {
        type: 'object',
        properties: {
          data: dataSchema
        }
      }
    ]
  };
}

function buildArraySchema(schemaName) {
  return {
    type: 'array',
    items: { $ref: `#/components/schemas/${schemaName}` }
  };
}

function buildQueryParams(method, path) {
  if (method !== 'get') {
    return [];
  }

  if (path.includes('{')) {
    return [];
  }

  if (path === '/api/health' || path === '/api/openapi.json') {
    return [];
  }

  return [
    {
      name: 'page',
      in: 'query',
      required: false,
      schema: { type: 'integer', minimum: 1, default: 1 },
      description: 'Page number for paginated list endpoints'
    },
    {
      name: 'limit',
      in: 'query',
      required: false,
      schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      description: 'Maximum number of records returned'
    },
    {
      name: 'sortBy',
      in: 'query',
      required: false,
      schema: { type: 'string' },
      description: 'Sort field'
    },
    {
      name: 'sortOrder',
      in: 'query',
      required: false,
      schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
      description: 'Sort direction'
    },
    {
      name: 'search',
      in: 'query',
      required: false,
      schema: { type: 'string' },
      description: 'Text search term when supported by the endpoint'
    }
  ];
}

function inferResourceSchema(path) {
  const segments = path.split('/').filter(Boolean);
  const resourceSegment = segments[1];
  return RESOURCE_SCHEMA_BY_SEGMENT[resourceSegment] ?? 'GenericRecord';
}

function getResponseDataSchema(method, path) {
  const exactKey = `${method.toUpperCase()} ${path}`;
  const override = RESPONSE_SCHEMA_OVERRIDES[exactKey];

  if (path === '/api/openapi.json') {
    return { $ref: '#/components/schemas/OpenApiDocument' };
  }

  if (override) {
    if (path.startsWith('/api/analytics/')) {
      return buildArraySchema(override);
    }
    return { $ref: `#/components/schemas/${override}` };
  }

  const resourceSchema = inferResourceSchema(path);

  if (method === 'delete') {
    return { $ref: '#/components/schemas/MessageResponse' };
  }

  if (method === 'get' && !path.includes('{')) {
    return buildArraySchema(resourceSchema);
  }

  if (path.includes('/attempts') && method === 'post') {
    return { $ref: '#/components/schemas/QuizAttempt' };
  }

  if (path.endsWith('/publish') && method === 'put') {
    return { $ref: '#/components/schemas/ReportCard' };
  }

  if (path.endsWith('/lock') && method === 'put') {
    return { $ref: '#/components/schemas/DiscussionThread' };
  }

  if (path.endsWith('/assign') && method === 'post') {
    return { $ref: '#/components/schemas/Asset' };
  }

  return { $ref: `#/components/schemas/${resourceSchema}` };
}

function getDefaultDataExample(method, path) {
  const resourceSchema = inferResourceSchema(path);
  const itemExample = SCHEMA_EXAMPLES[resourceSchema] ?? { id: 'sample-id' };

  if (method === 'get' && !path.includes('{')) {
    return [itemExample];
  }

  if (method === 'delete') {
    return { message: 'Deleted successfully' };
  }

  return itemExample;
}

function getResponseDataExample(method, path) {
  const key = `${method.toUpperCase()} ${path}`;
  return RESPONSE_EXAMPLES_BY_OPERATION[key] ?? getDefaultDataExample(method, path);
}

function getRequestBody(method, path) {
  if (!METHOD_WITH_BODY.has(method)) {
    return null;
  }

  const exactKey = `${method.toUpperCase()} ${path}`;
  const requestSchemaName = REQUEST_SCHEMA_OVERRIDES[exactKey] ?? 'GenericRecord';
  const required = !METHODS_WITH_OPTIONAL_BODY.has(method) || exactKey !== 'POST /api/auth/logout';
  const multipartSchemaName = MULTIPART_REQUEST_SCHEMA_OVERRIDES[exactKey];
  const jsonExample = REQUEST_EXAMPLES_BY_SCHEMA[requestSchemaName];
  const multipartExample = REQUEST_EXAMPLES_BY_SCHEMA[multipartSchemaName];

  const content = {
    'application/json': {
      schema: {
        $ref: `#/components/schemas/${requestSchemaName}`
      },
      ...(jsonExample ? { example: jsonExample } : {})
    }
  };

  if (multipartSchemaName) {
    content['multipart/form-data'] = {
      schema: {
        $ref: `#/components/schemas/${multipartSchemaName}`
      },
      ...(multipartExample ? { example: multipartExample } : {})
    };
  }

  return {
    required,
    content
  };
}

function buildSummary(method, path, tag) {
  const domain = toTitleCase(tag);

  if (path === '/api/health') {
    return 'Health check';
  }
  if (path === '/api/openapi.json') {
    return 'OpenAPI specification';
  }

  if (method === 'get' && !path.includes('{')) {
    return `List ${domain}`;
  }
  if (method === 'get' && path.includes('{')) {
    return `Get ${domain} by ID`;
  }
  if (method === 'post') {
    return `Create ${domain}`;
  }
  if (method === 'put' || method === 'patch') {
    return `Update ${domain}`;
  }
  if (method === 'delete') {
    return `Delete ${domain}`;
  }

  return `${method.toUpperCase()} ${path}`;
}

function buildDescription(method, path) {
  const docsKey = `${method.toUpperCase()} ${path}`;
  const roleNote =
    ROLE_NOTES_BY_OPERATION[docsKey] ?? ROLE_NOTES_BY_PREFIX.find(([prefix]) => path.startsWith(prefix))?.[1];
  const notes = roleNote ? `\n\nDevelopment access: ${roleNote}` : '';

  if (docsKey === 'POST /api/auth/login') {
    return `Authenticate user credentials and return a session token with role context.${notes}`;
  }
  if (docsKey === 'GET /api/auth/me') {
    return `Return current authenticated user profile and role metadata.${notes}`;
  }
  if (path.startsWith('/api/analytics/')) {
    return `Return aggregated metrics for analytics dashboards.${notes}`;
  }
  if (path.endsWith('/attempts')) {
    return `Submit a quiz attempt for scoring and persistence.${notes}`;
  }
  if (path.endsWith('/review')) {
    return `Apply manual review updates to a quiz attempt.${notes}`;
  }
  if (path.endsWith('/publish')) {
    return `Publish a generated report card.${notes}`;
  }
  if (path.endsWith('/assign')) {
    return `Assign an asset to a user/student record.${notes}`;
  }

  return `Auto-generated documentation entry for ${method.toUpperCase()} ${path}.${notes}`;
}

function buildResponses(method, path) {
  const dataSchema = getResponseDataSchema(method, path);
  const responseDataExample = getResponseDataExample(method, path);

  if (path === '/api/openapi.json') {
    return {
      200: {
        description: 'OpenAPI JSON document',
        content: {
          'application/json': {
            schema: dataSchema
          }
        }
      }
    };
  }

  const successStatus = method === 'post' ? 201 : 200;

  return {
    [successStatus]: {
      description: successStatus === 201 ? 'Created' : 'Successful response',
      content: {
        'application/json': {
          schema: buildSuccessSchema(dataSchema),
          example: {
            success: true,
            data: responseDataExample
          }
        }
      }
    },
    400: {
      description: 'Bad request',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    401: {
      description: 'Unauthorized',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    403: {
      description: 'Forbidden',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    404: {
      description: 'Not found',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    429: {
      description: 'Rate limit exceeded',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    },
    500: {
      description: 'Server error',
      content: {
        'application/json': {
          schema: {
            $ref: '#/components/schemas/ApiError'
          }
        }
      }
    }
  };
}

function buildOperation(method, openApiPath, tag) {
  const operation = {
    tags: [toTitleCase(tag)],
    operationId: buildOperationId(method, openApiPath),
    summary: buildSummary(method, openApiPath, tag),
    description: buildDescription(method, openApiPath),
    parameters: [...getPathParameters(openApiPath), ...buildQueryParams(method, openApiPath)],
    responses: buildResponses(method, openApiPath)
  };

  if (!NO_AUTH_PATHS.has(openApiPath)) {
    operation.security = [{ bearerAuth: [] }];
  }

  const requestBody = getRequestBody(method, openApiPath);
  if (requestBody) {
    operation.requestBody = requestBody;
  }

  return operation;
}

export function generateOpenApiSpec(app) {
  const endpoints = listEndpoints(app);
  const paths = {};
  const tagSet = new Set();

  for (const endpoint of endpoints) {
    if (!endpoint.path.startsWith('/api')) {
      continue;
    }
    if (endpoint.path.startsWith('/api/docs')) {
      continue;
    }

    const openApiPath = toOpenApiPath(endpoint.path);
    const tag = getTagFromPath(openApiPath);
    tagSet.add(tag);

    if (!paths[openApiPath]) {
      paths[openApiPath] = {};
    }

    for (const method of endpoint.methods) {
      const normalizedMethod = method.toLowerCase();
      if (normalizedMethod === 'head' || normalizedMethod === 'options') {
        continue;
      }

      paths[openApiPath][normalizedMethod] = buildOperation(normalizedMethod, openApiPath, tag);
    }
  }

  return {
    openapi: '3.0.3',
    info: {
      title: 'School Management System API',
      version: '1.0.0',
      description: DEV_DOC_DESCRIPTION,
      contact: {
        name: 'School Management Backend Team'
      }
    },
    // Relative first: it resolves to whichever host is serving these docs, so
    // "Try it out" works on staging/production and over LAN. The absolute
    // localhost entry stays available for tooling that needs a full URL.
    servers: [
      {
        url: '/',
        description: 'Current host'
      },
      {
        url: 'http://localhost:5000',
        description: 'Local development server (only when the API runs on this machine at port 5000)'
      }
    ],
    tags: [...tagSet]
      .sort((a, b) => a.localeCompare(b))
      .map((tagName) => ({
        name: toTitleCase(tagName),
        description: TAG_DESCRIPTIONS[toTitleCase(tagName)]
      })),
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        }
      },
      schemas: SCHEMAS
    },
    paths
  };
}
