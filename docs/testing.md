# Testing

| Check | Command | Needs Supabase | Proves |
| --- | --- | --- | --- |
| API tests | `npm test` | no | Rules, access and API docs are right |
| Lint | `npm run lint` | no | The code follows the style rules |
| Build | `npm run build` | no | The app compiles |
| Browser tests | `npm run test:e2e` | yes, with demo data | Sign-in, pages and queries work for real |

Run these from the top folder. `npm run check` runs the first three; do that before every pull request.
Run the browser tests as well when you change pages,
sign-in or database queries.

## API tests

```bash
cd backend
npm test                                      # everything, takes seconds
node --test test/routes.smoke.test.js         # one file
node --test --test-name-pattern="quiz"        # by name
```

| File | Checks |
| --- | --- |
| `routes.smoke.test.js` | Calls every route as every role and compares the answer with the API docs |
| `app.integration.test.js` | Behavior and access rules of the features |
| `openapi.test.js` | The API docs are complete and their examples are valid |
| `regressions.test.js` | Fixed bugs stay fixed |
| `dataFactory.test.js` | Generated data satisfies the database constraints |
| `filterRows.test.js`, `httpError.test.js` | Shared helpers |

> [!NOTE]
> These tests replace Supabase with a stand-in. A query with a wrong column can pass them and still
> fail in the real database. Only the browser tests, or trying it by hand, catch that.

## Browser tests

```bash
npm --prefix frontend exec playwright install chromium    # once
npm run test:e2e
```

[Playwright](https://playwright.dev) signs in as each role and opens the main pages. It starts both
servers if they are not running. The tests use the [demo logins](getting-started.md#5-sign-in), and
one of them changes the name of the admin and changes it back, so do not point them at real data.

| Variable | Default |
| --- | --- |
| `PLAYWRIGHT_BASE_URL` | `http://127.0.0.1:4200` |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | The demo admin; the same exists for `TEACHER`, `STUDENT` and `PARENT` |

There are no frontend unit tests.

## Load test

`npm run load:test` in `backend/` signs in with the demo accounts and sends read requests as a teacher
and a student to a running server. It fails when a limit below is exceeded. Raise the `RATE_LIMIT_`
settings of the server first, or most requests are refused.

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
| `LOAD_ADMIN_EMAIL`, `LOAD_ADMIN_PASSWORD` | The demo admin; the same exists for `TEACHER` and `STUDENT` |
