# API

REST API for RoomMate. Node.js, Express and Supabase, with no build step.

For first-time setup see [getting started](../docs/getting-started.md). To start the whole
project, use `npm run dev` in the top folder.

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

`db/schema.sql` creates a new database and `db/migrations/` upgrades an existing one. The tables and
the steps for changing them are in the [database guide](../docs/database.md).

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

`npm test` runs everything without a network. The files, the browser tests and the load test are
described in the [testing guide](../docs/testing.md).

## Security

- Every route except login, logout, health and the API docs requires a token.
- A role check is not enough for rows that belong to someone. Those also need a check from
  `src/shared/access/access.service.js`, because the database enforces nothing.
- Rate limits count per IP address, since they run before the token is verified.
- Changes are recorded in `audit_logs`, with passwords and tokens redacted.

More detail in the [architecture guide](../docs/architecture.md#access-control) and the
[platform document](doc/platform.module.md).
