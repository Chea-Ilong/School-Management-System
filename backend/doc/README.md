# Backend Feature Documentation

One document per feature module, describing what it does, the endpoints it exposes, the
tables it owns, and the rules that govern access to its data.

Each file is named `<feature>.module.md`.

## Index

### Identity and access

| Module | Covers |
| --- | --- |
| [Auth Module](auth.module.md) | Login, session identity, current-user profile |
| [Users Module](users.module.md) | Admin provisioning of login accounts |
| [Students Module](students.module.md) | Student profiles and their attendance/grade subresources |
| [Teachers Module](teachers.module.md) | Teacher profiles |
| [Parents Module](parents.module.md) | Parent profiles, child links, and the parent portal |

### Academic structure

| Module | Covers |
| --- | --- |
| [Classes Module](classes.module.md) | Class records |
| [Subjects Module](subjects.module.md) | Subject catalogue |
| [Class Subjects Module](class-subjects.module.md) | The class × subject × teacher join that scopes most teaching data |
| [Enrollments Module](enrollments.module.md) | Student membership of a class |
| [Timetable Module](timetable.module.md) | Recurring weekly period slots |

### Teaching and learning

| Module | Covers |
| --- | --- |
| [Assignments Module](assignments.module.md) | Assignment lifecycle |
| [Submissions Module](submissions.module.md) | Student submissions and file uploads |
| [Materials Module](materials.module.md) | Learning material distribution and uploads |
| [Grades Module](grades.module.md) | Per-assignment scoring |
| [Quizzes Module](quizzes.module.md) | Quizzes, attempts, auto-scoring, manual review, question bank |
| [Attendance Module](attendance.module.md) | Daily attendance capture |
| [Report Cards Module](report-cards.module.md) | Term report generation, publishing, transcripts |

### Communication

| Module | Covers |
| --- | --- |
| [Announcements Module](announcements.module.md) | Role- and class-targeted announcements |
| [Discussions Module](discussions.module.md) | Class discussion threads and moderation |
| [Messaging Module](messaging.module.md) | One-to-one direct messages |
| [Notifications Module](notifications.module.md) | Per-user notification feed |
| [Calendar Events Module](calendar-events.module.md) | School calendar |

### Operations

| Module | Covers |
| --- | --- |
| [Billing Module](billing.module.md) | Invoices and payments |
| [Leave Requests Module](leave-requests.module.md) | Leave submission, review, excused attendance |
| [Assets Module](assets.module.md) | Inventory and assignment of physical assets |
| [Analytics Module](analytics.module.md) | Aggregated dashboard metrics |
| [Audit Logs Module](audit-logs.module.md) | Mutation audit trail |

### Cross-cutting

| Module | Covers |
| --- | --- |
| [Platform Module](platform.module.md) | Auth/role/validation middleware, caching, rate limiting, errors, uploads, OpenAPI |

## Conventions that apply to every module

**The database enforces nothing.** `db/schema.sql` declares no row-level-security
policies, and every query runs through the Supabase **service-role** client. All access
control is application code. Read [Platform Module](platform.module.md) before adding an
endpoint.

**Three layers of access control**, in order:

1. `requireAuth` — validates the bearer token, resolves `req.appUser`.
2. `requireRole(...)` — coarse role gate, declared per route.
3. `accessService` — row-level relationship checks (is this teacher assigned to that
   class, is this parent linked to that child, does this invoice belong to this family).

A `requireRole` gate on its own is **not** access control for user-owned rows. Layer 3 is
what stops one family reading another's data.

**Response envelope.** Success is `{ success: true, data, message? }`; failure is
`{ success: false, message, data? }`. Validation failures list offending fields under
`data` as `[{ field, message }]`.

**List shape.** Most lists return a bare array unless the request supplies *both* `page` and
`limit`, in which case they return `{ rows, meta }`. Consumers must handle both. Billing,
messages, notifications and assets return `{ data, count, … }` instead, and audit logs always
`{ rows, meta }`. Swagger shows the shape of each.

**Roles** are `admin`, `teacher`, `student`, `parent`.

## Populating a database

| Command | Purpose |
| --- | --- |
| `npm run seed` | Fixed demo dataset with the documented logins |
| `npm run populate -- --dry-run` | Print a generated-data plan without writing |
| `npm run populate -- --profile=large` | Generate a large dataset |
| `npm run populate -- --help` | Every per-table size option |

`populate` sizes each table independently and is deterministic per `--seed`. See
[Platform Module](platform.module.md#seeding-and-test-data).

## Related documents

- [../README.md](../README.md) — commands, configuration, Swagger
- [Architecture](../../docs/architecture.md), [database](../../docs/database.md) and
  [testing](../../docs/testing.md) guides
- [../db/schema.sql](../db/schema.sql) — full schema
- [../../CLAUDE.md](../../CLAUDE.md) — architecture orientation
- Live API reference: `/api/docs` (Swagger UI), checked against the routes by the tests
