# Auth Module

Authenticates users against Supabase Auth and resolves the application identity that every
other module depends on. Nothing else in the backend talks to Supabase Auth for login.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | **public** | `authController.login` |
| POST | `/api/auth/logout` | authenticated | `authController.logout` |
| GET | `/api/auth/me` | authenticated | `authController.me` |
| PUT | `/api/auth/profile` | authenticated | `authController.updateProfile` |

`/api/auth/login` additionally sits behind the **strict** rate limiter
(`RATE_LIMIT_STRICT_MAX`, default 60 per 15-minute window).

---

## Two records per person

This is the central concept of the whole authorization model:

| Record | Lives in | Identified by | Owns |
| --- | --- | --- | --- |
| Supabase Auth user | Supabase `auth.users` | `auth_user_id` | credentials, JWT issuance |
| Application user | `public.users` | `id` | `role`, `full_name`, `email` |

They are joined by `public.users.auth_user_id`. **The role lives only on the application
row** — it is never read from the token, so changing a role is a database update, not a
token reissue.

---

### `POST /api/auth/login`

```json
{ "email": "admin@school.local", "password": "Admin123!" }
```

**Flow:**

1. `supabaseAnon.auth.signInWithPassword({ email, password })`
2. On success, look up `public.users` where `auth_user_id = signInData.user.id`
3. Return the access token together with the application user

**Response — 200:**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOi…",
    "appUser": {
      "id": "22222222-2222-4222-8222-222222222222",
      "auth_user_id": "11111111-1111-4111-8111-111111111111",
      "full_name": "Alex Carter",
      "email": "admin@school.local",
      "role": "admin"
    }
  }
}
```

**Failure modes:**

| Status | Meaning |
| --- | --- |
| 400 | `email` or `password` missing, or email malformed |
| 401 | Supabase rejected the credentials |
| **403** | Credentials were valid but **no `public.users` row matches** |

The 403 case is the classic first-run symptom. The response deliberately includes the
`auth_user_id` and `email` so an operator can create the missing row:

```json
{
  "success": false,
  "message": "Application user profile not found. Insert a row into public.users with auth_user_id from Supabase Auth.",
  "data": { "auth_user_id": "…", "email": "…" }
}
```

---

### `GET /api/auth/me`

Returns the auth user, the application user, and the **role profile**:

```json
{
  "success": true,
  "data": {
    "authUser": { "id": "…", "email": "…" },
    "appUser": { "id": "…", "role": "student" },
    "profile": { "id": "…", "user_id": "…", "student_code": "STU-1001" }
  }
}
```

`profile` is resolved only for `student` (a `students` row) and `teacher` (a `teachers`
row). For **admin and parent it is `null`** — a parent's profile must be fetched from
[Parents](parents.module.md) instead. Frontend code that assumes `profile` is always
populated breaks for those two roles.

---

### `PUT /api/auth/profile`

```json
{ "full_name": "Alex R. Carter" }
```

Updates `full_name` on the application row **and** mirrors it into the Supabase Auth user's
`user_metadata`. `full_name` is required and must be non-empty (400 otherwise). No other
field can be changed here — email and password changes go through
[Users](users.module.md) as an admin operation.

---

## How every other request authenticates

`requireAuth` (`src/shared/middlewares/auth.middleware.js`) runs on essentially every route:

```
Authorization: Bearer <token>
  → supabaseAdmin.auth.getUser(token)      → the auth user
  → SELECT * FROM users WHERE auth_user_id → req.appUser
```

| Outcome | Status |
| --- | --- |
| Header missing or not `Bearer <token>` | 401 "Missing or invalid bearer token" |
| Supabase rejects the token | 401 "Invalid token" |
| **Supabase times out / network failure** | **503** "Auth service timeout" |
| Token valid but no `public.users` row | 403 "Application user profile not found" |

The 503 case is deliberate: a connectivity failure is a retryable outage, not an invalid
session, so clients should not discard the token and log the user out.

### The app-user cache

The `public.users` lookup is cached in-process:

| Property | Value |
| --- | --- |
| TTL | 60 seconds |
| Max entries | 5,000 (oldest evicted) |
| Disabled when | `NODE_ENV === 'test'` |
| Invalidated on role change | **no** |

A role change therefore takes up to a minute to take effect, and a demoted account keeps its
old privileges for that window.

---

## Data model

Table `users`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `auth_user_id` | uuid | **UNIQUE**, NOT NULL |
| `full_name` | text | NOT NULL |
| `email` | text | **UNIQUE**, NOT NULL |
| `role` | text | NOT NULL, CHECK `admin` \| `teacher` \| `student` \| `parent` |
| `created_at` | timestamptz | NOT NULL default `now()` |

`full_name` is the **only** name column — there is no `first_name` / `last_name`.
`auth_user_id` has no foreign key to Supabase's `auth.users` (different schema), so nothing
at the database level guarantees the auth account still exists.

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/auth/auth.routes.js` | Route definitions; login is the only public route |
| `src/modules/auth/auth.controller.js` | Login, logout, me, profile |
| `src/shared/middlewares/auth.middleware.js` | `requireAuth`, app-user resolution and cache |
| `src/shared/config/supabaseClient.js` | `supabaseAnon` (login) vs `supabaseAdmin` (everything else) |
| `src/modules/auth/auth.validators.js` | `authLoginRules` |

---

## Gotchas

- **`supabaseAnon` is used for login, `supabaseAdmin` for everything else.** Signing in with
  the service-role client would bypass password checks entirely.
- **Logout is client-side only.** The handler returns success without revoking anything, so
  an exfiltrated token stays valid until Supabase expires it.
- **The role in the JWT is not authoritative** — and is never parsed. Only `req.appUser.role`
  is used.
- **Deleting a `public.users` row orphans the auth account.** It can still authenticate but
  every request 403s at `requireAuth`.
- Swagger's **Authorize** dialog wants the raw token; it prepends `Bearer ` itself. Pasting
  `Bearer <token>` produces `Bearer Bearer <token>` and a 401 on every route.
