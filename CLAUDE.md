# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository Layout

One full-stack project in two packages. The root `package.json` only holds scripts that run both (`npm install`, `npm run dev`, `npm run check`); each side keeps its own dependencies and lockfile (no npm workspaces).

- `backend/` — Express + Supabase REST API (ES modules, no build step)
- `frontend/` — Angular 19 standalone-component SPA
- `docs/` — guides: getting started, user guide, architecture, database, testing, deployment; plus a roadmap for features that are not built yet

## Commands

### Backend (`cd backend`)

```bash
npm run dev            # nodemon src/server.js
npm start              # node src/server.js
npm test               # node --test  (no network needed — Supabase is stubbed)
npm run seed           # node scripts/seed.mjs — writes demo data to the live Supabase project
npm run load:test      # concurrency load profile against a running server
```

Run a subset of tests:

```bash
node --test test/filterRows.test.js
node --test --test-name-pattern="quiz"
```

Requires `backend/.env` (copy from `.env.example`). `src/shared/config/env.js` throws at import time if `SUPABASE_URL`, `SUPABASE_ANON_KEY`, or `SUPABASE_SERVICE_ROLE_KEY` are missing — tests set fake values themselves, so `npm test` works without a real project.

### Frontend (`cd frontend`)

```bash
npm start              # ng serve with proxy.conf.json (4200 -> backend 5000)
npm run build          # production build to dist/frontend/browser
npm run lint           # ng lint (eslint + angular-eslint over src/**/*.{ts,html})
npm run test:e2e       # playwright; auto-starts backend + frontend via webServer config
```

Keep `ng2-charts` on the major version made for the installed Angular (8 for Angular 19); a newer one makes `npm install` fail with ERESOLVE. `@angular/cdk` is only there because `ng2-charts` requires it.

There are no unit tests. Playwright is the only frontend test lane (`npx playwright install chromium` once); it signs in for real, so it needs a reachable Supabase project with the demo accounts.

`prestart`/`prebuild` run `scripts/generate-app-config.mjs`, which writes the gitignored `src/assets/app-config.js` from `FRONTEND_API_URL` (default `/api`). `environment.apiUrl` reads that file at runtime via `window.__APP_CONFIG__`, so the API base URL is a *runtime* value, not baked into the bundle.

## Architecture

### Authorization is entirely in application code

`db/schema.sql` defines no RLS policies, and every model call goes through `supabaseAdmin` (service-role key). **The database enforces nothing.** All scoping lives in Express, in three layers:

1. `requireAuth` (`shared/middlewares/auth.middleware.js`) — validates the Supabase bearer token, then resolves the matching `public.users` row onto `req.appUser` (cached 60s in-process, disabled when `NODE_ENV=test`). Supabase-auth network timeouts are mapped to `503`, not `401`.
2. `requireRole('admin', 'teacher', ...)` (`shared/middlewares/role.middleware.js`) — coarse role gate, applied per-route in `modules/*/*.routes.js`.
3. `accessService` (`shared/access/access.service.js`) — the row-level layer. Controllers call it to resolve the caller's teacher/student/parent profile and assert relationship access (`ensureTeacherHasClassSubjectAccess`, `ensureParentHasStudentAccess`, `ensureStudentOwnsRecord`, …). It throws `HttpError` with the right status.

Any new endpoint touching student-scoped data must go through layer 3 — a `requireRole` check alone leaks other students' rows.

The trap to watch for: a controller that spreads `createCrudController(...)` inherits `getById`/`update`/`remove`/`create` handlers that consult `req.appUser` nowhere. Mounting one of those on a route gated only by `requireRole('admin','parent','student','teacher')` hands every authenticated user object-level access to the whole table. If you spread the base controller, either override the single-row handlers with an `accessService` check or keep them on admin-only routes. `accessService` already provides `getBillingScopeUserIds`, `ensureCanAccessInvoice`/`Payment`, `ensureOwnsNotification`, `ensureIsConversationParticipant` and `ensureCanAccessLeaveRequest` for this.

### Backend layout

`src/modules/<feature>/` holds everything one feature owns (`*.routes.js`, `*.controller.js`, `*.service.js`, `*.model.js`, `*.validators.js`, `*.openapi.js`); `src/shared/` holds what several features use. A module may import another module's models and services, never its controllers; the exception is a route file mounting a nested read (`/students/:id/attendance`). Controllers do not touch `supabaseAdmin` — queries belong in models.

### Backend request flow

`routes → controllers → models → supabaseAdmin`, with `*.service.js` files for cross-domain logic (`quiz.service.js` scoring/sanitizing, `storage.service.js` uploads + signed URLs, `notification.service.js` fan-out, `auditLog.service.js`).

- **List endpoints branch by role in the controller**, not the model. The admin branch passes `req.query` straight to `model.getAll` (which turns unknown query keys into `.eq()` filters — see `shared/crud/_base.model.js`); non-admin branches fetch a pre-scoped row set by ID list, then apply `filterRows(rows, req.query)` in memory. `assignment.controller.js` is the canonical example. Both paths skip `RESERVED_FILTER_KEYS` from `shared/utils/filterRows.js` (`page`, `limit`, `sortBy`, `sortOrder`, `cursor`, `q`); a hand-written `getAll` must skip them too, or a pagination param becomes a column predicate.
- **Models** are `createCrudModel('table')` spread into an object plus hand-written `getByXIds` helpers.
- **Pagination is opt-in**: `getAll` returns a bare array unless both `page` and `limit` are present, in which case it returns `{ rows, meta }`. Frontend code must handle both shapes, and any controller that post-processes the result (attaching files, hydrating, filtering) must go through `mapPaginatedRows` from `utils/pagination.js` rather than calling `.map` on it directly.
- **Responses** are always `{ success, data, message? }` via `utils/apiResponse.js`. Errors go through `next(error)` → `errorHandler`, which runs `normalizeError` (`utils/httpError.js`) to map Postgres/PostgREST codes to HTTP status (`PGRST116`→404, `23505`→409, `23503`→400, schema-cache misses→503 with an "apply schema.sql" hint). Stack traces are opt-in: they are included only when `NODE_ENV` is explicitly `development` or `test`, so an unset value stays safe.
- **Validation** is `express-validator` rule arrays exported from each module's `*.validators.js` (shared rules are in `shared/validation/rules.js`), each wrapped with the `validate` middleware and inserted in the route chain. Validation only checks shape — it never establishes ownership, so a rule array is not a substitute for an `accessService` check.

### Cross-cutting middleware (order matters, see `src/app.js`)

`auditMiddleware` and `responseCache` are mounted globally before the routers, and **both no-op when `NODE_ENV === 'test'`**; `responseCache` also bypasses on `Authorization: Bearer token`, the literal token used throughout the integration tests. (Tests that need either one active must set `NODE_ENV` to `development` for their duration and use a different token — see the cache and audit tests at the end of the integration suite.) Response caching is keyed on method + URL + auth header, only for an explicit path allowlist in `responseCache.middleware.js`; a non-GET evicts every cached entry whose path is a prefix of the mutated path, so a `PUT /api/users/u1` clears the cached `GET /api/users`. A new cacheable resource must be added to that allowlist or its GETs stay uncached.

Because the mount prefix is stripped from `req.url` during router dispatch, anything derived from the path for logging must be captured when the middleware runs, not inside a `res.on('finish')` callback — `req.params`, by contrast, is only populated once a route matches, so it must be read in the callback.

Rate limiting is keyed by client IP. It deliberately does **not** key on the token's `sub`: the limiters run before `requireAuth`, so that value is unverified and a caller could mint a fresh one per request to bypass the limit entirely. `/api/auth/login` and `/api/payments` use the strict limiter; `/api/direct-messages` gets a higher messaging cap.

### OpenAPI docs are checked against the app

`src/shared/docs/openapi.js` joins the mounted routes with the `operations` map in each module's `*.openapi.js`, keyed `"METHOD /api/path/{id}"`. Every route needs an entry with its summary, roles, request body, response schema and list kind; the format is in `backend/doc/platform.module.md`. A new module's file must be listed in `shared/docs/moduleDocs.js`, and route mounts must stay in `app.js` or discovery misses them.

`test/openapi.test.js` fails on a missing or stale entry, an unused schema, or an example that does not match its schema. `test/routes.smoke.test.js` calls every route as every role and fails when the documented roles, status or response shape differ from what happened. So changing `requireRole`, a status code or a list's shape means updating the entry too.

### Frontend

Standalone components bootstrapped in `main.ts`; no NgModules. Routing is `app.routes.ts` → one lazy `routes/<role>.routes.ts` per role, each gated by `authGuard` + `roleGuard` reading `data: { roles: [...] }`.

- `SessionService` holds `{ token, appUser }` in an Angular signal mirrored to `localStorage`; `authInterceptor` attaches the bearer token and, on any non-login 401, clears the session/cache and redirects to `/auth/login`.
- `ApiService` wraps HttpClient with a 15s TTL read-through cache plus in-flight request dedupe (`RequestCacheService`); **any** POST/PUT/DELETE clears the entire cache. Pass `{ noCache: true }` for reads that must be fresh.
- Code is grouped by feature: `features/<feature>/data/` holds the API class (`<feature>.api.ts`, extending `FeatureApi`, which unwraps `{success,data}`) and row types (`<feature>.types.ts`); `admin/`, `teacher/`, `student/` and `parent/` hold that feature's pages per role. Where a role sees fewer columns, its type is derived with `Omit`/`Pick` and it has its own API method.
- Parent pages that list one child's records extend `ChildRecordsPage` (`features/parents/components/`).
- Sidebar navigation is data-driven from `core/layout/sidebar/sidebar.config.ts` (`SIDEBAR_GROUPS` keyed by role) — a new page needs an entry there (with an `icon`) plus the route.
- Styling: colours are RGB-channel CSS variables in `src/styles.css` (light and dark), exposed to Tailwind as `ink`/`soft`/`mute` text, `page`/`card`/`raised` surfaces, `line`, `accent` (fill) and `link` (text). Use those, never `gray-*`, `bg-white` or hex values, or dark mode breaks. `ThemeService` sets `data-theme` on `<html>`; the toggle is in the top bar.
- Shared classes live in `src/styles.css`: `.field` (a `<label>` wrapping a `<span>` and its input), `.app-input`, `.btn-*`, `.app-card`, `.app-panel`, `.app-table`, `.list-toolbar`, `.tabs`, `.modal`. Show any status as `<span class="status" [attr.data-status]="x">{{ x }}</span>`; a new status value needs adding to the colour lists there.
- `<app-icon name="...">` draws icons from `shared/components/icon/icons.ts` (paths copied from Lucide). Charts can't read CSS variables, so `chart-theme.ts` resolves them and the analytics page redraws on theme change.

## Working notes

- Schema changes: append a dated file to `backend/db/migrations/` **and** update `backend/db/schema.sql` (fresh environments apply only `schema.sql` plus the analytics rollup views; migrations are applied in filename order for upgrades).
- Uploads use multer memory storage (max 5 files, `MAX_UPLOAD_BYTES`); `storage.service.js` lazily creates the Supabase bucket on first upload and serves files as 1-hour signed URLs.
- Insert a single row as an object, not `[row]`: for a list, supabase-js names every key, so an `undefined` field is stored as null instead of the column default. The stubbed tests do not run queries, so check new ones against a real database.
- `npm run seed` writes to whatever Supabase project `.env` points at. Demo credentials are listed in `docs/getting-started.md` and `README.md`.
- Node v25 is installed locally and Angular warns about it; it works for dev but is not a supported target.
