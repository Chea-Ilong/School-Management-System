# Audit Logs Module

An append-only trail of every mutating API request. Written automatically by middleware,
readable only by admins.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/audit-logs` | **admin** | `list` |

Router-level gate: `requireAuth, requireRole('admin')`.

**There is no write endpoint.** Entries come exclusively from the middleware — the trail
cannot be forged or amended through the API.

---

## What gets logged

`auditMiddleware` is mounted globally in `app.js`, **before** the routers. It records a row
when all of the following hold:

| Condition | |
| --- | --- |
| Method is `POST`, `PUT`, `PATCH` or `DELETE` | reads are not logged |
| Path starts with `/api/` | |
| Path is not `/api/health`, `/api/openapi.json` or `/api/docs` | |
| `NODE_ENV !== 'test'` | the middleware no-ops during tests |

The row is written on the response **`finish`** event, so it captures the real outcome
including the status code, and never delays the response. The write is fire-and-forget: a
logging failure is printed to the console and does not affect the request.

Failed requests are logged too, with `success: false` — which makes the table useful for
spotting repeated authorization failures.

---

## The capture-timing subtlety

Two values are captured at deliberately different moments:

| Value | Captured | Why |
| --- | --- | --- |
| `resource` | **when the middleware runs** | Express strips the router mount prefix from `req.url` during dispatch and restores it only when the router calls `next()` — which a handler that ends the response never does. Reading `req.path` in the `finish` callback yields `/<id>` and produces `unknown`. |
| `resource_id` | **in the `finish` callback** | `req.params` is only populated once a route layer matches, so it is empty when the middleware runs. |

Getting either the wrong way round silently degrades the audit trail rather than erroring.

---

## Data model

Table `audit_logs`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `actor_user_id` | uuid | → `users(id)` SET NULL, nullable |
| `actor_role` | text | CHECK `admin` \| `teacher` \| `student` \| `parent`, nullable |
| `action` | text | NOT NULL — the HTTP method |
| `resource` | text | NOT NULL — first path segment after `/api` |
| `resource_id` | text | nullable |
| `path` | text | NOT NULL — `req.originalUrl` |
| `status_code` | integer | NOT NULL |
| `success` | boolean | NOT NULL default `true` — `status < 400` |
| `ip_address` | text | nullable |
| `user_agent` | text | nullable |
| `metadata` | jsonb | NOT NULL default `{}` |
| `created_at` | timestamptz | NOT NULL default `now()` |

`metadata` holds `duration_ms` plus the request `params`, `query` and **`body`**.

---

## `metadata.body` is sensitive

The raw request body is persisted. That means:

- `POST /api/users` writes the **new user's password** into `audit_logs.metadata`
- `PUT /api/users/:id` writes any **password change**
- `POST /api/auth/login` is *not* affected — login is a POST to `/api/auth`, and it is
  logged, so its body (including the password) is recorded too

Treat this table as containing secrets: restrict database access, and consider redacting
`password` before it is written if the trail is exported anywhere.

---

## Error reference

| Status | Cause |
| --- | --- |
| 403 | Any non-admin caller |

The middleware itself never returns an error to the client; logging failures are swallowed.

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/audit-logs/auditLog.routes.js` | Admin-only read route |
| `src/shared/middlewares/audit.middleware.js` | Capture, timing, dispatch |
| `src/modules/audit-logs/auditLog.service.js` | Persistence |
| `src/modules/audit-logs/auditLog.controller.js` | List with filters |

---

## Gotchas

- **Reads are not audited.** A user reading data they should not see leaves no trace here —
  only mutations are recorded.
- **`actor_user_id` is null for pre-authentication failures**, since `req.appUser` does not
  exist yet when the request is rejected.
- **The middleware runs before `requireAuth`**, so it sees `req.appUser` only at finish time.
- **Filtering by `resource`** uses an exact match (`students`, not `/api/students`).
- Nothing prunes this table; it grows with every mutation.
