# Backend

REST API for the school management system. Node.js, Express and Supabase, with no build step.

For first-time setup see the [main README](../../README.md).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start on port 5000 and restart on changes |
| `npm start` | Start without watching |
| `npm test` | Run all tests; needs no network or Supabase project |
| `npm run seed` | Write demo data and the demo logins |
| `npm run populate` | Write a large generated dataset, see `npm run populate -- --help` |
| `npm run load:test` | Put load on a running server |

⚠️ `seed` and `populate` write to the Supabase project named in `.env`.

## Structure

```text
backend/
├── db/
│   ├── schema.sql            # full schema for a new database
│   └── migrations/           # dated changes for an existing one
├── doc/                      # one document per feature
├── scripts/
│   ├── seed.mjs              # demo data with known logins
│   ├── populate.mjs          # generated data of any size
│   ├── load-profile.mjs      # load test
│   └── lib/
├── src/
│   ├── app.js                # middleware and route mounts
│   ├── server.js
│   ├── modules/<feature>/    # everything one feature owns
│   └── shared/               # code used by several features
└── test/
```

Files in a module:

| File | Holds |
| --- | --- |
| `*.routes.js` | Endpoints and who may call them |
| `*.controller.js` | Request handling and row-level checks |
| `*.service.js` | Business logic, where there is any |
| `*.model.js` | Database queries |
| `*.validators.js` | Request validation |
| `*.openapi.js` | API documentation |

A module may use another module's models and services, but not its controllers. The exception
is a route file mounting a nested read, such as `GET /students/:id/attendance`.

## Configuration

Copy `.env.example` to `.env`. Only the first three have no default.

| Variable | Default | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | required | Project address |
| `SUPABASE_ANON_KEY` | required | Used for signing in |
| `SUPABASE_SERVICE_ROLE_KEY` | required | Used for all data access. Keep it secret |
| `NODE_ENV` | `development` | Set to `production` when deployed |
| `PORT` | `5000` | |
| `CLIENT_URL` | `http://localhost:4200` | The frontend address allowed by CORS |
| `TRUST_PROXY` | `false` | `true` behind a proxy, or all clients share one rate limit |
| `STORAGE_MATERIALS_BUCKET` | `school-materials` | Created on first upload |
| `STORAGE_SUBMISSIONS_BUCKET` | `school-submissions` | Created on first upload |
| `MAX_UPLOAD_BYTES` | `10485760` | Per file |
| `RESPONSE_CACHE_TTL_MS` | `10000` | How long some GET responses are reused |
| `RESPONSE_CACHE_MAX_ENTRIES` | `2000` | |
| `RATE_LIMIT_WINDOW_MS` | `900000` | 15 minutes |
| `RATE_LIMIT_DEFAULT_MAX` | `300` | Requests per IP and window |
| `RATE_LIMIT_STRICT_MAX` | `60` | Login and payments |
| `RATE_LIMIT_MESSAGING_MAX` | `600` | Direct messages |

`NODE_ENV` changes two things. Error responses contain stack traces only when it is explicitly
`development` or `test`. Swagger keeps your token after a reload unless it is `production`.

## Database

- **New database:** run `db/schema.sql`, then
  `db/migrations/2026-04-01_add_analytics_rollups.sql`, whose two views are not in the schema
  file. The other migrations add nothing but indexes to a new database; run them too if you
  expect a lot of data.
- **Existing database:** run the migrations you have not applied yet, in filename order.
- **Changing the schema:** add a dated migration and make the same change in `schema.sql`.

To start over with clean demo data, reset the database in Supabase, apply the schema again and
run `npm run seed`.

## API documentation

With the server running, Swagger is at http://localhost:5000/api/docs and the raw OpenAPI file
at http://localhost:5000/api/openapi.json.

To call protected endpoints from Swagger:

1. Run `POST /api/auth/login` with a demo login.
2. Copy `data.token` from the response.
3. Click **Authorize** and paste the token alone, without `Bearer` in front.

The documentation is built from the mounted routes and the `*.openapi.js` file of each module.
Tests compare it with the running app, so a route without documentation, or with the wrong
roles, status or response shape, fails `npm test`. The format is described in the
[platform document](doc/platform.module.md#generated-openapi).

## Tests

```bash
npm test                                          # everything
node --test test/routes.smoke.test.js             # one file
node --test --test-name-pattern="quiz"            # by name
```

| File | Checks |
| --- | --- |
| `routes.smoke.test.js` | Calls every route as every role and compares the answer with the API docs |
| `app.integration.test.js` | Behavior and access rules of the features |
| `openapi.test.js` | The API docs are complete and their examples are valid |
| `regressions.test.js` | Bugs that were fixed stay fixed |
| `dataFactory.test.js` | Generated data satisfies the database constraints |
| `filterRows.test.js`, `httpError.test.js` | Shared helpers |

Supabase is replaced by a stand-in, so the tests do not prove that the queries match the real
database. The browser tests in `frontend/` do that.

### Load test

`npm run load:test` signs in with the demo accounts and sends read requests as a teacher and
a student. It fails when any limit is exceeded. Raise the rate limits first, or most requests
are refused.

| Variable | Default |
| --- | --- |
| `LOAD_BASE_URL` | `http://127.0.0.1:5000/api` |
| `LOAD_CONCURRENCY` | `100` |
| `LOAD_DURATION_SEC` | `60` |
| `LOAD_THINK_MIN_MS`, `LOAD_THINK_MAX_MS` | `15`, `120` |
| `LOAD_REQUEST_TIMEOUT_MS` | `8000` |
| `LOAD_MAX_FAIL_RATE` | `0.05` |
| `LOAD_MAX_P95_MS` | `1200` |
| `LOAD_MIN_REQUESTS` | `200` |
| `LOAD_JSON` | `false`; `true` prints JSON |
| `LOAD_ADMIN_EMAIL`, `LOAD_ADMIN_PASSWORD` | the demo admin; the same exists for `TEACHER` and `STUDENT` |

## Security

- Every route except login, logout, health and the API docs requires a token.
- A role check is not enough for rows that belong to someone. Those also need a check from
  `src/shared/access/access.service.js`, because the database enforces nothing.
- Rate limits count per IP address, since they run before the token is verified.
- Changes are recorded in `audit_logs`, with passwords and tokens redacted.

More detail in the [platform document](doc/platform.module.md).
