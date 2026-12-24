// Smoke coverage for every route mounted in src/app.js.
//
// The point is breadth, not depth: each mounted method+path is exercised once with a
// stubbed Supabase layer, and the route passes if it is reachable and does not blow up.
// It catches whole classes of regression that the targeted integration tests miss —
// a router unmounted, a handler renamed, a controller crashing on the response shape a
// model actually returns, a middleware throwing before the handler runs.
//
// Each response is also held against the route's *.openapi.js entry, so the API docs
// cannot drift from the real roles, status codes and response shapes.
//
// Route discovery is dynamic (express-list-endpoints over the live app), so a new route
// is covered the moment it is mounted; nothing needs updating here.

import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import listEndpoints from 'express-list-endpoints';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'anon-key';
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'service-role-key';
process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:4200';
// The suite issues one request per route; keep the limiter out of the way.
process.env.RATE_LIMIT_DEFAULT_MAX = '100000';
process.env.RATE_LIMIT_STRICT_MAX = '100000';
process.env.RATE_LIMIT_MESSAGING_MAX = '100000';

const [{ default: app }, { supabaseAdmin, supabaseAnon }, { storageService }, { generateOpenApiSpec }, { mergeDocs }] = await Promise.all([
  import('../src/app.js'),
  import('../src/shared/config/supabaseClient.js'),
  import('../src/shared/storage/storage.service.js'),
  import('../src/shared/docs/openapi.js'),
  import('../src/shared/docs/moduleDocs.js')
]);

const spec = generateOpenApiSpec(app);
const documented = mergeDocs('operations');

const UUID = '11111111-1111-4111-8111-111111111111';
const AUTH_USER = { id: '22222222-2222-4222-8222-222222222222', email: 'admin@example.com' };

const ROLES = ['admin', 'teacher', 'student', 'parent'];

// Mutated per request so every route is driven through each role's branch.
let currentRole = 'admin';

const appUserFor = (role) => ({
  id: UUID,
  auth_user_id: AUTH_USER.id,
  full_name: `Smoke ${role}`,
  email: `${role}@example.com`,
  role
});

// One permissive row shape covering the columns the controllers read. Individual tables
// override only what they need on top of it.
const BASE_ROW = {
  id: UUID,
  user_id: UUID,
  student_id: UUID,
  teacher_id: UUID,
  parent_id: UUID,
  class_id: UUID,
  subject_id: UUID,
  class_subject_id: UUID,
  assignment_id: UUID,
  quiz_id: UUID,
  invoice_id: UUID,
  conversation_id: UUID,
  sender_id: UUID,
  thread_id: UUID,
  report_card_id: UUID,
  asset_id: UUID,
  created_by: UUID,
  created_by_user_id: UUID,
  created_by_role: 'teacher',
  marked_by: UUID,
  posted_by: UUID,
  reviewed_by: UUID,
  full_name: 'Smoke User',
  email: 'smoke@school.local',
  role: 'admin',
  title: 'Smoke Title',
  body: 'Smoke body',
  content: 'Smoke content',
  message: 'Smoke message',
  message_body: 'Smoke message',
  description: 'Smoke description',
  reason: 'Smoke reason',
  name: 'Smoke Asset',
  status: 'pending',
  amount: 100,
  score: 90,
  max_score: 100,
  points: 5,
  attempt_limit: 3,
  attempt_number: 1,
  date: '2026-04-01',
  start_date: '2026-04-01',
  end_date: '2026-04-05',
  due_date: '2099-04-10T23:59:59.000Z',
  available_from: '2020-01-01T00:00:00.000Z',
  starts_at: '2099-04-15T09:00:00.000Z',
  ends_at: '2099-04-15T10:30:00.000Z',
  payment_date: '2026-04-01T09:00:00.000Z',
  created_at: '2026-04-01T09:00:00.000Z',
  day_of_week: 1,
  start_time: '08:30:00',
  end_time: '09:30:00',
  locked: false,
  is_read: false,
  questions: [
    {
      id: UUID,
      prompt: 'Smoke question?',
      question_type: 'multiple_choice',
      options: ['a', 'b'],
      correct_option: 0,
      points: 5
    }
  ],
  answers: [{ question_id: UUID, selected_option: 0, auto_score: 0, manual_score: 0 }],
  entries: [],
  bucket_name: 'smoke-bucket',
  storage_path: 'smoke/file.pdf',
  original_name: 'file.pdf',
  entity_type: 'material',
  entity_id: UUID
};

const rowFor = (table) => {
  if (table === 'users') return { ...BASE_ROW, ...appUserFor(currentRole) };
  if (table === 'students') return { ...BASE_ROW, student_code: 'STU-1' };
  // studentParentModel selects 'relationship_type, students(*)' and flattens the embed,
  // so the nested object has to be present or every parent-portal check denies access.
  if (table === 'student_parents') {
    return { ...BASE_ROW, relationship_type: 'guardian', students: { ...BASE_ROW, student_code: 'STU-1' } };
  }
  if (table === 'teachers') return { ...BASE_ROW, teacher_code: 'TCH-1' };
  if (table === 'attendance') return { ...BASE_ROW, status: 'present' };
  if (table === 'payments') return { ...BASE_ROW, status: 'completed', payment_method: 'card' };
  if (table === 'quiz_attempts') return { ...BASE_ROW, status: 'graded' };
  if (table === 'submissions') return { ...BASE_ROW, status: 'submitted' };
  return BASE_ROW;
};

// Chainable PostgREST-shaped stub: every filter/modifier returns itself, terminal calls
// resolve. Awaiting the builder yields a list; .single()/.maybeSingle() yield one row.
const makeBuilder = (table) => {
  const builder = {};
  const chainable = [
    'select', 'eq', 'neq', 'in', 'order', 'range', 'limit', 'lt', 'lte', 'gt', 'gte',
    'or', 'match', 'is', 'ilike', 'like', 'contains', 'overlaps', 'filter', 'not',
    'textSearch', 'returns', 'insert', 'update', 'upsert', 'delete'
  ];

  chainable.forEach((method) => {
    builder[method] = () => builder;
  });

  builder.single = async () => ({ data: rowFor(table), error: null });
  builder.maybeSingle = async () => ({ data: rowFor(table), error: null });
  builder.then = (resolve, reject) =>
    Promise.resolve({ data: [rowFor(table)], count: 1, error: null }).then(resolve, reject);

  return builder;
};

supabaseAdmin.from = (table) => makeBuilder(table);
supabaseAnon.from = (table) => makeBuilder(table);

supabaseAdmin.auth.getUser = async () => ({ data: { user: AUTH_USER }, error: null });
supabaseAdmin.auth.admin.createUser = async () => ({ data: { user: AUTH_USER }, error: null });
supabaseAdmin.auth.admin.deleteUser = async () => ({ data: null, error: null });
supabaseAdmin.auth.admin.updateUserById = async () => ({ data: { user: AUTH_USER }, error: null });
supabaseAnon.auth.signInWithPassword = async () => ({
  data: { user: AUTH_USER, session: { access_token: 'smoke-token' } },
  error: null
});

supabaseAdmin.storage = {
  listBuckets: async () => ({ data: [{ name: 'smoke-bucket' }], error: null }),
  createBucket: async () => ({ data: null, error: null }),
  from: () => ({
    upload: async () => ({ data: { path: 'smoke/file.pdf' }, error: null }),
    remove: async () => ({ data: null, error: null }),
    createSignedUrl: async () => ({ data: { signedUrl: 'https://example.test/signed' }, error: null })
  })
};

storageService.listFilesByEntity = async () => new Map();
storageService.uploadFiles = async () => [];
storageService.deleteFilesByEntity = async () => {};

// Sent to every write route. Individual validators reject what they do not recognise —
// a 400 is a perfectly good smoke result, since it proves the chain ran.
const GENERIC_BODY = {
  ...BASE_ROW,
  password: 'SecurePass123',
  student_code: 'STU-1',
  teacher_code: 'TCH-1',
  class_name: 'Grade 8 - A',
  academic_year: '2026-2027',
  subject_name: 'Science',
  subject_code: 'SCI-8',
  payment_method: 'card',
  relationship_type: 'guardian',
  reviews: [{ question_id: UUID, manual_score: 1 }],
  term_label: 'Term 1',
  event_type: 'exam',
  asset_type: 'laptop',
  type: 'system'
};

// Routes whose validators demand a shape the generic body cannot satisfy (conflicting
// status enums, date-only fields, a question at the top level rather than nested).
const BODY_OVERRIDES = {
  'POST /api/attendance': { student_id: UUID, class_id: UUID, date: '2026-04-01', status: 'present' },
  'PUT /api/attendance/:id': { status: 'present' },
  'POST /api/invoices/admin': { user_id: UUID, title: 'Smoke Invoice', amount: 100, due_date: '2026-12-31' },
  'PUT /api/invoices/admin/:id': { status: 'paid' },
  'POST /api/payments': { invoice_id: UUID, amount: 50, payment_method: 'card' },
  'POST /api/payments/admin': { invoice_id: UUID, amount: 50, payment_method: 'card', status: 'completed' },
  'PUT /api/payments/admin/:id': { status: 'completed' },
  'POST /api/quiz-bank': {
    class_subject_id: UUID,
    prompt: 'Smoke question?',
    question_type: 'multiple_choice',
    options: ['a', 'b'],
    correct_option: 0,
    default_points: 5
  },
  'POST /api/submissions': { assignment_id: UUID, submission_text: 'Smoke submission text' },
  'POST /api/leave-requests': {
    start_date: '2026-09-01',
    end_date: '2026-09-05',
    reason: 'Smoke leave reason'
  },
  'PUT /api/leave-requests/:id': { status: 'approved', review_comment: 'Smoke review' },
  'PUT /api/notifications/:id': { is_read: true },
  'PUT /api/direct-messages/:id': { is_read: true }
};

const bodyFor = (method, routePath) => ({
  ...GENERIC_BODY,
  ...(BODY_OVERRIDES[`${method.toUpperCase()} ${routePath}`] || {})
});

const buildPath = (routePath) =>
  routePath
    .split('/')
    .map((segment) => (segment.startsWith(':') ? UUID : segment))
    .join('/');

const endpoints = listEndpoints(app)
  .filter((endpoint) => endpoint.path.startsWith('/api') && !endpoint.path.startsWith('/api/docs'))
  .flatMap((endpoint) =>
    endpoint.methods
      .filter((method) => !['HEAD', 'OPTIONS'].includes(method))
      .map((method) => ({ method: method.toLowerCase(), routePath: endpoint.path }))
  )
  .sort((a, b) => a.routePath.localeCompare(b.routePath) || a.method.localeCompare(b.method));

// Every namespace mounted in src/app.js. Discovery alone cannot catch an accidentally
// unmounted router — it would just silently test fewer routes — so the expected set is
// pinned here. Add a line when you mount a new router.
const EXPECTED_NAMESPACES = [
  'health', 'openapi.json', 'auth', 'users', 'students', 'teachers', 'classes', 'subjects',
  'class-subjects', 'enrollments', 'attendance', 'assignments', 'grades', 'announcements',
  'materials', 'submissions', 'quizzes', 'quiz-attempts', 'quiz-bank', 'timetable',
  'calendar-events', 'report-cards', 'discussions', 'parents', 'invoices', 'payments',
  'direct-messages', 'leave-requests', 'notifications', 'analytics', 'assets', 'audit-logs'
];

test('every router in app.js is mounted and discoverable', () => {
  assert.ok(endpoints.length > 100, `expected the full API surface, found ${endpoints.length} routes`);

  const mounted = new Set(endpoints.map((entry) => entry.routePath.split('/')[2]));

  const missing = EXPECTED_NAMESPACES.filter((namespace) => !mounted.has(namespace));
  assert.deepEqual(missing, [], `these routers are not mounted in app.js: ${missing.join(', ')}`);

  // And nothing is mounted that this list does not know about, so coverage stays honest.
  const unexpected = [...mounted].filter((namespace) => !EXPECTED_NAMESPACES.includes(namespace));
  assert.deepEqual(unexpected, [], `new namespaces found — add them to EXPECTED_NAMESPACES: ${unexpected.join(', ')}`);
});

const PAGE_KEYS = {
  rows: ['meta', 'rows'],
  offset: ['count', 'data', 'limit', 'page'],
  cursor: ['count', 'data', 'limit', 'nextCursor', 'page'],
  cursorOnly: ['count', 'data', 'nextCursor']
};

const assertMatchesDocs = (label, key, role, response) => {
  const entry = documented[key];
  assert.ok(entry, `${key} has no entry in its module's *.openapi.js`);

  const [method, path] = key.split(' ');
  assert.ok(
    spec.paths[path][method.toLowerCase()].responses[response.status],
    `${label} answered ${response.status}, which the docs do not list`
  );

  const blocked = response.body?.message === 'Insufficient role permissions';
  const allowed = entry.isPublic || entry.roles.includes(role);
  assert.equal(blocked, !allowed, `${label}: the docs say ${allowed ? 'allowed' : 'blocked'}, the route says otherwise`);

  if (response.status >= 300 || entry.raw) return;
  const { data } = response.body;
  if (entry.returns === null) return assert.equal(data, null, `${label} is documented as returning null`);

  const pageKeys = PAGE_KEYS[entry.list];
  if (pageKeys) return assert.deepEqual(Object.keys(data).sort(), pageKeys, `${label} page shape`);
  assert.equal(Array.isArray(data), Boolean(entry.list), `${label} array vs single record`);
};

const results = [];

for (const { method, routePath } of endpoints) {
  test(`smoke ${method.toUpperCase()} ${routePath}`, async () => {
    const url = buildPath(routePath);
    const statusByRole = {};

    // Drive the route once per role: role gates and the role-branching inside the
    // controllers (admin sees all / teacher scoped to classes / student to self /
    // parent to linked children) are all exercised.
    for (const role of ROLES) {
      currentRole = role;

      let pending = request(app)[method](url).set('Authorization', 'Bearer smoke-token');
      if (['post', 'put', 'patch'].includes(method)) {
        pending = pending.send(bodyFor(method, routePath));
      }

      const response = await pending;
      statusByRole[role] = response.status;

      // The route is mounted: the 404 fall-through handler never ran.
      assert.doesNotMatch(
        String(response.body?.message || ''),
        /^Route not found/,
        `${method.toUpperCase()} ${url} is not mounted`
      );

      // Nothing threw past the controller. 4xx is fine — validators and role gates are
      // doing their job — but a 5xx means the handler itself broke.
      assert.ok(
        response.status < 500,
        `${method.toUpperCase()} ${url} as ${role} returned ${response.status}: ` +
          JSON.stringify(response.body).slice(0, 300)
      );

      const key = `${method.toUpperCase()} ${routePath.replace(/:(\w+)/g, '{$1}')}`;
      assertMatchesDocs(`${key} as ${role}`, key, role, response);
    }

    currentRole = 'admin';
    results.push({ method, routePath, statusByRole });

    // Every route must be usable by at least one role, otherwise it is dead surface.
    const reachable = Object.values(statusByRole).some((status) => status < 400);
    assert.ok(
      reachable,
      `${method.toUpperCase()} ${url} is unreachable for every role: ${JSON.stringify(statusByRole)}`
    );
  });
}

test('every discovered route was exercised', () => {
  assert.equal(results.length, endpoints.length);

  const statuses = results.flatMap((result) => Object.values(result.statusByRole));
  const byStatusClass = statuses.reduce((acc, status) => {
    const bucket = `${Math.floor(status / 100)}xx`;
    acc[bucket] = (acc[bucket] || 0) + 1;
    return acc;
  }, {});

  console.log(
    `  smoke summary: ${results.length} routes x ${ROLES.length} roles = ${statuses.length} requests ->`,
    byStatusClass
  );

  // With a stubbed data layer a systemic break (bad middleware, broken auth resolution)
  // would sink this well below the threshold.
  const okCount = statuses.filter((status) => status < 400).length;
  assert.ok(
    okCount >= Math.floor(statuses.length * 0.5),
    `only ${okCount}/${statuses.length} requests returned <400; expected most to succeed`
  );
});
