// Bugs that got past the stubbed models: each test looks at the query or the response
// itself, and checks written columns against db/schema.sql.
import test, { afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://example.supabase.co';
process.env.SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || 'anon-key';
process.env.SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || 'service-role-key';

const [{ default: app }, { supabaseAdmin }] = await Promise.all([
  import('../src/app.js'),
  import('../src/shared/config/supabaseClient.js')
]);
const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');

const ID = (digit) => `${String(digit).repeat(8)}-${String(digit).repeat(4)}-4${String(digit).repeat(3)}-8${String(digit).repeat(3)}-${String(digit).repeat(12)}`;
const USER = ID(1);
const STUDENT = ID(2);
const PARENT = ID(3);
const ASSET = ID(4);
const BORROWER = ID(5);

const columnsOf = (table) => {
  const [, body] = schema.match(new RegExp(`create table if not exists ${table} \\(([\\s\\S]*?)\\n\\);`));
  return new Map(body.trim().split('\n').map((line) => [line.trim().split(' ')[0], line]));
};

const assertFitsSchema = ({ table, payload, isList }) => {
  const columns = columnsOf(table);
  for (const [name, value] of Object.entries(payload)) {
    assert.ok(columns.has(name), `${table} has no column ${name}`);
    // supabase-js names every key of a list insert, so an undefined one becomes null, not the default.
    if (value === undefined && isList) assert.ok(!/not null/.test(columns.get(name)), `${table}.${name} would be null`);
    const allowed = columns.get(name).match(/check \(\w+ in \(([^)]*)\)/)?.[1];
    if (allowed) assert.ok(allowed.includes(`'${value}'`), `${table}.${name} does not allow ${value}`);
  }
};

const original = { from: supabaseAdmin.from, getUser: supabaseAdmin.auth.getUser };
afterEach(() => {
  supabaseAdmin.from = original.from;
  supabaseAdmin.auth.getUser = original.getUser;
});

// Serves rows per table, applying eq/neq/in, and records every query.
const useDatabase = (role, tables = {}) => {
  const queries = [];
  const data = { users: [{ id: USER, auth_user_id: USER, role }], ...tables };
  supabaseAdmin.auth.getUser = async () => ({ data: { user: { id: USER } }, error: null });
  supabaseAdmin.from = (table) => {
    const query = { table, action: 'select', filters: [] };
    queries.push(query);
    let rows = [...(data[table] ?? [])];
    let single = false;
    const result = () => {
      const found = query.action === 'insert' ? query.rows.map((row) => ({ id: 'new-row', ...row })) : rows;
      return { data: single ? found[0] ?? null : found, count: found.length, error: null };
    };
    const builder = new Proxy({}, {
      get: (_, method) => {
        if (method === 'then') return (resolve) => resolve(result());
        return (...args) => {
          if (['insert', 'update', 'delete'].includes(method)) {
            query.action = method;
            query.isList = Array.isArray(args[0]);
            query.rows = [].concat(args[0]);
            query.payload = query.rows[0];
          }
          if (method === 'select') query.columns = args[0];
          if (method === 'or') query.filters.push([method, args[0]]);
          if (['eq', 'neq', 'in'].includes(method)) {
            const [column, value] = args;
            query.filters.push([method, column, value]);
            rows = rows.filter((row) => {
              if (!(column in row)) return true;
              if (method === 'in') return value.includes(row[column]);
              return (row[column] === value) === (method === 'eq');
            });
          }
          if (method === 'single' || method === 'maybeSingle') single = true;
          return builder;
        };
      }
    });
    return builder;
  };
  return queries;
};

const call = (method, path) => request(app)[method](path).set('Authorization', 'Bearer token');

const parentTables = {
  parents: [{ id: PARENT, user_id: USER }],
  student_parents: [{ parent_id: PARENT, student_id: STUDENT, relationship_type: 'parent', students: { id: STUDENT } }]
};

test('a parent gets only the published report cards of a child', async () => {
  useDatabase('parent', {
    ...parentTables,
    report_cards: [
      { id: 'draft-card', student_id: STUDENT, status: 'draft' },
      { id: 'published-card', student_id: STUDENT, status: 'published' }
    ]
  });

  for (const query of ['', '?status=draft']) {
    const response = await call('get', `/api/parents/students/${STUDENT}/report-cards${query}`);
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data.map((card) => card.id), query ? [] : ['published-card']);
  }
});

test('a parent gets quizzes without their answers', async () => {
  useDatabase('parent', {
    ...parentTables,
    enrollments: [{ student_id: STUDENT, class_id: ID(6) }],
    class_subjects: [{ id: ID(7), class_id: ID(6) }],
    quizzes: [
      {
        id: ID(8),
        class_subject_id: ID(7),
        questions: [{ id: 'q1', prompt: '2 + 2?', options: ['4', '5'], correct_option: 0, expected_answer: 'four' }]
      }
    ]
  });

  const response = await call('get', `/api/parents/students/${STUDENT}/quizzes`);
  assert.equal(response.status, 200);
  const [question] = response.body.data[0].questions;
  assert.equal(question.prompt, '2 + 2?');
  assert.ok(!('correct_option' in question) && !('expected_answer' in question), JSON.stringify(question));
});

test('the parent portal gets the names it shows: the child and the assignment', async () => {
  const queries = useDatabase('parent', parentTables);
  assert.equal((await call('get', '/api/parents/students')).status, 200);
  assert.equal((await call('get', `/api/parents/students/${STUDENT}/grades`)).status, 200);

  const columns = (table) => queries.filter((query) => query.table === table).map((query) => query.columns).join();
  assert.match(columns('student_parents'), /users\(full_name\)/);
  assert.match(columns('grades'), /assignments\(title\)/);
});

test('assigning an asset records it, closes the previous assignment and updates the asset', async () => {
  const queries = useDatabase('admin', { assets: [{ id: ASSET, status: 'available' }] });

  const response = await call('post', `/api/assets/${ASSET}/assign`).send({
    user_id: BORROWER,
    due_date: '2026-06-30T00:00:00.000Z'
  });
  assert.equal(response.status, 201, response.body.message);

  const writes = queries.filter((query) => query.action !== 'select');
  writes.forEach(assertFitsSchema);

  const [created, closed, asset] = writes;
  assert.equal(created.action, 'insert');
  assert.equal(created.payload.user_id, BORROWER);
  assert.equal(created.payload.assigned_by, USER);
  assert.equal(created.payload.status, 'active');
  assert.equal(created.payload.due_date, '2026-06-30T00:00:00.000Z');

  assert.equal(closed.table, 'asset_assignments');
  assert.equal(closed.payload.status, 'returned');
  assert.ok(closed.filters.some(([method, column]) => method === 'neq' && column === 'id'), 'must not close the new one');

  assert.deepEqual([asset.table, asset.payload], ['assets', { status: 'assigned' }]);
});

test('assigning an asset that does not exist answers 404 and writes nothing', async () => {
  const queries = useDatabase('admin');
  const from = supabaseAdmin.from;
  supabaseAdmin.from = (table) =>
    table === 'assets'
      ? { select: () => ({ eq: () => ({ single: async () => ({ data: null, error: { code: 'PGRST116' } }) }) }) }
      : from(table);

  const response = await call('post', `/api/assets/${ASSET}/assign`).send({ user_id: BORROWER });
  assert.equal(response.status, 404);
  assert.ok(queries.every((query) => query.action === 'select'));
});

test('marking all notifications as read only writes columns that exist', async () => {
  const queries = useDatabase('student');
  const response = await call('put', '/api/notifications/read-all');
  assert.equal(response.status, 200);

  const update = queries.find((query) => query.table === 'notifications');
  assertFitsSchema(update);
  assert.deepEqual(update.payload, { is_read: true });
  assert.ok(update.filters.some(([method, column, value]) => method === 'eq' && column === 'user_id' && value === USER));
});

// One class with a student, their parent and a teacher, plus someone of each role outside it.
const CLASS = ID(6);
const person = (name, role) => ({ id: name, auth_user_id: name, role });
const school = {
  users: [
    { id: USER, auth_user_id: USER, role: 'admin' },
    ...['student', 'parent', 'teacher'].flatMap((role) => [person(`${role}-in`, role), person(`${role}-out`, role)])
  ],
  enrollments: [{ student_id: 's-in', class_id: CLASS }, { student_id: 's-out', class_id: 'other' }],
  students: [{ id: 's-in', user_id: 'student-in' }, { id: 's-out', user_id: 'student-out' }],
  student_parents: [{ student_id: 's-in', parent_id: 'p-in' }, { student_id: 's-out', parent_id: 'p-out' }],
  parents: [{ id: 'p-in', user_id: 'parent-in' }, { id: 'p-out', user_id: 'parent-out' }],
  class_subjects: [{ id: 'cs', class_id: CLASS, teacher_id: 't-in' }, { id: 'cs2', class_id: 'other', teacher_id: 't-out' }],
  teachers: [{ id: 't-in', user_id: 'teacher-in' }, { id: 't-out', user_id: 'teacher-out' }]
};
const sentNotifications = (queries) =>
  Object.fromEntries(
    queries
      .filter((query) => query.table === 'notifications' && query.action === 'insert')
      .flatMap((query) => query.rows.map((row) => [row.user_id, row.link]))
  );

test('an announcement notifies exactly the people who can read it', async () => {
  const announce = async (body) => {
    const queries = useDatabase('admin', school);
    const response = await call('post', '/api/announcements').send({ title: 'Trip', content: 'Text', ...body });
    assert.equal(response.status, 201, response.body.message);
    return Object.keys(sentNotifications(queries)).sort();
  };

  assert.deepEqual(await announce({ class_id: CLASS }), ['parent-in', 'student-in', 'teacher-in']);
  assert.deepEqual(await announce({ class_id: CLASS, target_role: 'student' }), ['student-in']);
  assert.deepEqual(await announce({ class_id: CLASS, target_role: 'parent' }), ['parent-in']);
  assert.deepEqual(await announce({ class_id: CLASS, target_role: 'teacher' }), ['teacher-in']);
  assert.deepEqual(await announce({ target_role: 'parent' }), ['parent-in', 'parent-out']);
  assert.equal((await announce({})).length, school.users.length);
});

test('every notification links to a page its receiver can open', async () => {
  const routes = Object.fromEntries(
    await Promise.all(
      ['admin', 'teacher', 'student', 'parent'].map(async (role) => {
        const source = await readFile(new URL(`../../frontend/src/app/routes/${role}.routes.ts`, import.meta.url), 'utf8');
        return [role, [...source.matchAll(/path: '([^']+)'/g)].map(([, path]) => `/${role}/${path}`)];
      })
    )
  );
  const { notificationService } = await import('../src/modules/notifications/notification.service.js');
  const events = [
    ['notifyAnnouncementCreated', { title: 'Trip' }],
    ['notifyGradePosted', { student_id: 's-in' }],
    ['notifyAttendanceAbsent', { student_id: 's-in', status: 'absent' }],
    ['notifyAssignmentCreated', { class_subject_id: 'cs', title: 'Essay' }],
    ['notifyReportCardCreated', { student_id: 's-in' }],
    ['notifyLeaveRequested', { user_id: 'parent-in' }]
  ];

  for (const [event, payload] of events) {
    const queries = useDatabase('admin', school);
    await notificationService[event](payload);
    const sent = Object.entries(sentNotifications(queries));
    assert.ok(sent.length, `${event} sent nothing`);
    for (const [userId, link] of sent) {
      const { role } = school.users.find((user) => user.id === userId);
      assert.ok(routes[role].includes(link), `${event} sends a ${role} to ${link}`);
    }
  }
});

test('announcements and events can target parents, who see them through their child', async () => {
  const columns = ['announcements', 'calendar_events'].map((table) => columnsOf(table).get('target_role'));
  columns.forEach((column) => assert.match(column, /'parent'/));

  const event = { title: 'Meeting', event_type: 'meeting', starts_at: '2026-04-15T09:00:00Z', ends_at: '2026-04-15T10:00:00Z' };
  for (const [path, body] of [['announcements', { title: 'Hello', content: 'Text' }], ['calendar-events', event]]) {
    useDatabase('admin', school);
    const created = await call('post', `/api/${path}`).send({ ...body, target_role: 'parent' });
    assert.equal(created.status, 201, path);

    const queries = useDatabase('parent', parentTables);
    const listed = await call('get', `/api/parents/students/${STUDENT}/${path}`);
    assert.equal(listed.status, 200);
    const { filters } = queries.find((query) => query.table === path.replace('-', '_'));
    assert.deepEqual(filters[0], ['or', 'target_role.is.null,target_role.in.(student,parent)']);
  }
});

test('returning an asset closes its assignment and makes it available', async () => {
  const asset = { id: ASSET, status: 'assigned' };
  const open = { id: ID(7), asset_id: ASSET, status: 'active' };
  const queries = useDatabase('admin', { assets: [asset], asset_assignments: [open] });

  const response = await call('post', `/api/assets/${ASSET}/return`).send({ condition_on_return: 'Scratched' });
  assert.equal(response.status, 200, response.body.message);

  const [closed, updated] = queries.filter((query) => query.action !== 'select');
  [closed, updated].forEach(assertFitsSchema);
  assert.equal(closed.payload.status, 'returned');
  assert.equal(closed.payload.condition_on_return, 'Scratched');
  assert.ok(closed.payload.return_date);
  assert.deepEqual([updated.table, updated.payload], ['assets', { status: 'available' }]);

  useDatabase('admin', { assets: [{ id: ASSET, status: 'available' }] });
  assert.equal((await call('post', `/api/assets/${ASSET}/return`)).status, 409);
});

test('quiz results are percentages of what each quiz was worth', async () => {
  useDatabase('admin', {
    class_subjects: [{ id: 'cs' }],
    quizzes: [{ id: 'quiz' }],
    quiz_attempts: [{ quiz_id: 'quiz', score: 18, max_score: 20 }, { quiz_id: 'quiz', score: 4, max_score: 10 }]
  });
  const response = await call('get', '/api/analytics/quiz-performance');
  assert.deepEqual(response.body.data, { avg_score: 65, attempts: 2, pass_rate: 50 });
});

test('a value the database does not allow answers 400', async () => {
  const { normalizeError } = await import('../src/shared/utils/httpError.js');
  assert.equal(normalizeError({ code: '23514' }).statusCode, 400);
});

test('paging parameters on the calendar are not treated as columns', async () => {
  const queries = useDatabase('admin');
  const response = await call('get', '/api/calendar-events?page=1&limit=20&sortBy=title&event_type=exam');
  assert.equal(response.status, 200);
  const { filters } = queries.find((query) => query.table === 'calendar_events');
  assert.deepEqual(filters, [['eq', 'event_type', 'exam']]);
});
