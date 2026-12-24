# Platform Module

The cross-cutting machinery every feature module sits on: authentication, authorization,
validation, caching, rate limiting, uploads, error translation and generated API docs.
Read this before adding an endpoint.

## The rule that governs everything

`db/schema.sql` declares **no row-level-security policies**, and every query runs through
the Supabase **service-role** client (`supabaseAdmin`), which bypasses RLS even where it
exists. The database therefore enforces nothing about who may see what.

**All access control is application code.** An endpoint that returns or mutates a
user-owned row and does not perform a row-level check is a data leak, regardless of the
role gate in front of it.

## Middleware order

Mounted in `src/app.js`, in this order:

1. `cors` (origin `CLIENT_URL`), `helmet`, `morgan`, `express.json({ limit: '1mb' })`
2. `auditMiddleware` — see [Audit Logs](audit-logs.module.md)
3. `responseCache`
4. rate limiters
5. the feature routers
6. `notFound`, then `errorHandler`

Steps 2 and 3 run **before** the routers and therefore before `requireAuth`.

## The three layers of access control

| Layer | Where | Enforces |
| --- | --- | --- |
| `requireAuth` | `shared/middlewares/auth.middleware.js` | Valid bearer token; resolves `req.appUser` |
| `requireRole(...)` | `shared/middlewares/role.middleware.js` | Caller's role is in the allowed list |
| `accessService` | `shared/access/access.service.js` | The row actually belongs to this caller |

`requireAuth` validates the token with Supabase, then loads the matching `public.users`
row. That lookup is cached in-process for 60 seconds (disabled when `NODE_ENV=test`) and is
not invalidated on role change. Auth-service timeouts return **503**, not 401.

### The inherited-CRUD trap

`createCrudController(model)` returns generic `list`/`getById`/`create`/`update`/`remove`
handlers that consult `req.appUser` **nowhere**. Spreading it into a controller and mounting
the inherited single-row handlers on a route gated only by
`requireRole('admin','parent','student','teacher')` gives every authenticated user
object-level access to the whole table.

If you spread the base controller, either override the single-row handlers with an
`accessService` check, or keep them on admin-only routes.

Available row-level helpers: `ensureAppUserCanAccessStudent`,
`ensureTeacherHasClassSubjectAccess`, `ensureParentHasStudentAccess`,
`ensureStudentOwnsRecord`, `getBillingScopeUserIds`, `ensureCanAccessInvoice`,
`ensureCanAccessPayment`, `ensureOwnsNotification`, `ensureIsConversationParticipant`,
`ensureCanAccessLeaveRequest`, `ensureCanFileLeaveForStudent`.

## Validation

`express-validator` rule arrays exported from each module's `<name>.validators.js`, each wrapped by
`withValidation` from `src/shared/validation/rules.js` (which appends the `validate` middleware) and inserted into the route
chain. Failures return **400** with the offending fields under `data` as
`[{ field, message }]`.

Validation checks **shape only**. It never establishes ownership — a rule array is not a
substitute for an `accessService` check.

## Data access conventions

- `createCrudModel(table)` provides `getAll`, `getById`, `create`, `update`, `remove`.
- `getAll` turns unknown query keys into `.eq()` filters, skipping the reserved keys
  `page`, `limit`, `sortBy`, `sortOrder`, `cursor`, `q`. `filterRows` (the in-memory
  equivalent used by role-scoped branches) skips the same `RESERVED_FILTER_KEYS`. A model with
  its own `getAll` must skip them too, or a pagination parameter becomes a column predicate.
- **Pagination is opt-in.** `getAll` returns a bare array unless *both* `page` and `limit`
  are supplied, in which case it returns `{ rows, meta }`. Any controller that
  post-processes the result must go through `mapPaginatedRows` from `shared/utils/pagination.js`
  rather than calling `.map` on it directly.

## Response and error contract

Success: `{ success: true, data, message? }` via `shared/utils/apiResponse.js`.
Failure: `{ success: false, message, data? }`.

Controllers call `next(error)`; `errorHandler` runs `normalizeError`
(`shared/utils/httpError.js`), which maps database codes to HTTP status:

| Code | Status |
| --- | --- |
| `PGRST116` (no row) | 404 |
| `PGRST205` / schema-cache miss | 503, with an "apply schema.sql" hint |
| `23505` unique violation | 409 |
| `23503` foreign-key violation | 400 |
| `22P02` invalid text representation | 400 |
| `23514` check violation | 400 |
| anything else | 500 |

Stack traces are returned **only** when `NODE_ENV` is explicitly `development` or `test`.
An unset `NODE_ENV` keeps them off.

## Response cache

`shared/middlewares/responseCache.middleware.js`. Keyed on method + URL + `Authorization` header,
applied only to an explicit path allowlist, TTL `RESPONSE_CACHE_TTL_MS` (default 10s).

A non-GET evicts every cached entry whose path is a prefix of the mutated path, so
`PUT /api/users/u1` clears the cached `GET /api/users`. The middleware no-ops when
`NODE_ENV=test` and bypasses the literal token `Bearer token` used in the test suite.

A new cacheable resource must be added to the allowlist or its GETs stay uncached.

## Rate limiting

Three limiters, all keyed on **client IP**:

| Limiter | Applies to | Default max |
| --- | --- | --- |
| default | all `/api/` | `RATE_LIMIT_DEFAULT_MAX` (300) |
| strict | `/api/auth/login`, `/api/payments` | `RATE_LIMIT_STRICT_MAX` (60) |
| messaging | `/api/direct-messages` | `RATE_LIMIT_MESSAGING_MAX` (600) |

They deliberately do **not** key on the token's `sub`: the limiters run before
`requireAuth`, so that value is unverified and a caller could mint a fresh one per request
to bypass the limit entirely. Per-user limiting would have to move behind authentication.

Set `TRUST_PROXY=true` behind a load balancer, or every client appears to share one IP.

## Uploads

`shared/middlewares/upload.middleware.js` — multer, memory storage, max 5 files,
`MAX_UPLOAD_BYTES` (default 10 MB). `storage.service.js` sanitises the filename, writes to
the Supabase bucket, records a row in `uploaded_files`, and returns one-hour signed URLs.
Buckets are created lazily on first successful upload.

Used by [Materials](materials.module.md) and [Submissions](submissions.module.md).

## Generated OpenAPI

`src/shared/docs/openapi.js` lists the mounted routes with `express-list-endpoints` and joins
each one with its entry in the module's own `<name>.openapi.js`. The result is served as
Swagger UI at `/api/docs` and as JSON at `/api/openapi.json`.

Each module file exports `operations` (one entry per route), `schemas`, `examples`,
`requestExamples` and `tagDescriptions`. An operation looks like this:

```js
'GET /api/enrollments': {
  summary: 'List enrollments',
  roles: SCHOOL,
  scope: 'Teachers see enrollments in classes they teach; students their own.',
  list: 'adminPaged',
  filters: ['student_id', 'class_id'],
  returns: 'Enrollment'
}
```

| Key | Meaning |
| --- | --- |
| `summary` | Short title, unique across the API |
| `roles` / `isPublic` | Who passes `requireRole`. Constants are in `shared/docs/schemaFields.js` |
| `scope` | The row-level limit, in words |
| `notes` | Anything else a caller must know |
| `body`, `multipart`, `bodyOptional` | Request schema names |
| `returns` | Schema of one record, or `null` |
| `list` | How a list is returned, see below |
| `filters`, `query`, `sortBy` | Query parameters. Filter types come from the `returns` schema |
| `status`, `conflict`, `errors` | Success code if not 200 or 201, text for 409, other errors |
| `example` | Response example, when the one of the schema does not fit |

| `list` | `data` in the response |
| --- | --- |
| `array` | always a bare array |
| `paged` | a bare array, or `{ rows, meta }` when both `page` and `limit` are sent |
| `adminPaged` | the same, but only admins can paginate |
| `rows` | always `{ rows, meta }` |
| `offset` | `{ data, count, page, limit }` |
| `cursor` | `offset` plus `nextCursor` |
| `cursorOnly` | `{ data, count, nextCursor }` |

To add an endpoint, mount the route in `src/app.js`, add its entry, and list the file of a new
module in `src/shared/docs/moduleDocs.js`. The tests fail when a route has no entry, or when
its roles, status codes or response shape differ from what the route really does.

## Environment

Required: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. `env.js` throws at
import time if one is missing. Everything else has a default. See [../README.md](../README.md).

## Resilience

`shared/config/supabaseClient.js` wraps `fetch` with `resilientFetch`, which retries twice on
408/425/429/5xx and network errors — **for idempotent methods only**. `POST`, `PATCH` and
`DELETE` are never replayed, because a write that timed out may already have been
committed.

## Seeding and test data

Two scripts write data, with different purposes:

| Script | Command | Produces |
| --- | --- | --- |
| `scripts/seed.mjs` | `npm run seed` | A fixed, hand-written demo dataset with **known logins** |
| `scripts/populate.mjs` | `npm run populate` | A **generated** dataset of any size, for load and pagination work |

`populate.mjs` takes a per-table size for every table, either from a profile
(`tiny`/`small`/`medium`/`large`/`huge`), a `--scale` multiplier, or an individual override:

```bash
npm run populate -- --dry-run                       # print the plan, write nothing
npm run populate -- --profile=large --scale=2       # ~680k rows
npm run populate -- --students=500 --attendanceDays=40
npm run populate -- --truncate --yes --profile=tiny # wipe, then repopulate
npm run populate -- --profile=small --with-logins=1 # one real login per role
```

It is **deterministic**: the same `--seed` always produces the same database.

Generated users receive a synthetic `auth_user_id` and therefore **cannot log in** — that is
what makes bulk volume feasible, since a real Supabase Auth account costs an API call each.
Use `--with-logins=n` to create real accounts for a sample, or use `npm run seed` when you
need the documented demo credentials.

The row-building logic lives in `scripts/lib/dataFactory.mjs` and is pure, so
`test/dataFactory.test.js` can assert that generated rows satisfy every unique index, CHECK
constraint and foreign key in `schema.sql` without touching a database.

## Tests

| File | Covers |
| --- | --- |
| `test/app.integration.test.js` | Targeted behaviour and authorization regressions |
| `test/routes.smoke.test.js` | Every mounted route, called as all four roles and compared with its API docs |
| `test/openapi.test.js` | The API docs are complete, and every example matches its schema |
| `test/regressions.test.js` | Fixed bugs, with written columns checked against `schema.sql` |
| `test/dataFactory.test.js` | Generated data satisfies every schema constraint |
| `test/filterRows.test.js`, `test/httpError.test.js` | Unit coverage for the shared utilities |

All of them stub Supabase entirely; no network access or real project is needed.

The smoke test discovers routes dynamically, so a newly mounted router is covered
automatically — but it also pins the expected namespace list, so an accidentally *unmounted*
router fails the suite rather than silently reducing coverage.
