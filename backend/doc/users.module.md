# Users Module

Admin-only provisioning of login accounts. Creating a user here is the first step for every
person in the system; their role profile — student, teacher or parent — is created
separately in the module that owns it.

---

## Endpoints

Every route is behind `requireAuth` **and** a router-level `requireRole('admin')`, so the
whole module is admin-only.

| Method | Path | Handler |
| --- | --- | --- |
| GET | `/api/users` | `list` |
| POST | `/api/users` | `create` — provisions Supabase Auth **and** the app row |
| GET | `/api/users/:id` | `getById` |
| PUT | `/api/users/:id` | `update` — mirrors changes back to Supabase Auth |
| DELETE | `/api/users/:id` | `remove` — deletes the app row, then the Supabase Auth account |

`/api/users` is on the response-cache allowlist, so repeated list calls may be served from
cache for up to `RESPONSE_CACHE_TTL_MS`.

---

### `POST /api/users` — a two-system write

```json
{
  "full_name": "Mia Hayes",
  "email": "mia.hayes@school.local",
  "password": "SecurePass123",
  "role": "teacher"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `full_name` | yes | non-empty |
| `email` | yes | valid email, unique |
| `password` | yes | minimum length enforced by `userCreateRules` |
| `role` | yes | `admin` \| `teacher` \| `student` \| `parent` |

The handler writes to **two systems that share no transaction**:

```
1. supabaseAdmin.auth.admin.createUser({ email, password, email_confirm: true,
                                         user_metadata: { full_name, role } })
2. userModel.create({ auth_user_id: authData.user.id, full_name, email, role })
```

**If step 2 fails, step 1 is rolled back** by deleting the just-created auth user. Without
that compensation a half-provisioned account would occupy the email address — unable to log
in, and blocking every retry with a duplicate-email error.

**Response — 201:** the created `public.users` row (never the password).

---

### `PUT /api/users/:id` — mirrored update

```json
{ "full_name": "Mia R. Hayes", "email": "mia.r@school.local", "password": "NewPass123", "role": "admin" }
```

Two writes again, in the other direction:

| Field changed | Written to |
| --- | --- |
| `full_name`, `role` | `public.users` **and** auth `user_metadata` |
| `email` | `public.users` **and** the auth user's email |
| `password` | auth user only |

`auth_user_id` is set at creation and never changed.

The auth update is skipped entirely when none of `email`, `password`, `full_name` or `role`
is present, so a no-op PUT does not make a pointless Supabase call.

---

## Data model

Table `users` — see [Auth](auth.module.md) for the full column list and the relationship to
Supabase Auth.

Only `full_name`, `email` and `role` are writable from this module.

---

## Provisioning a complete person

Creating a login is never sufficient on its own:

| Role | After `POST /api/users` |
| --- | --- |
| admin | nothing further — admins have no profile table |
| teacher | `POST /api/teachers` with the new `user_id` |
| student | `POST /api/students` with the new `user_id` |
| parent | `POST /api/parents`, then link children via `POST /api/parents/:parentId/students/:studentId` |

A parent with a login but no child links can authenticate and reach **nothing** — every
portal endpoint 403s. That is the single most common "the account is broken" report.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure — malformed email, weak password, invalid role |
| 403 | Caller is not an admin |
| 404 | User id does not exist |
| 409 | Email already in use (`23505`) |
| 500 | Supabase Auth rejected the creation for a reason not mapped by `normalizeError` |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/users/user.routes.js` | Routes; router-level admin gate |
| `src/modules/users/user.controller.js` | Provisioning, rollback, auth mirroring, field whitelist |
| `src/modules/users/user.model.js` | `userModel` — generic CRUD over `users` |
| `src/modules/users/user.validators.js` | `userCreateRules`, `userUpdateRules` |

---

## Gotchas

- **`DELETE` writes to two systems.** The application row goes first, then the Supabase Auth
  account. If the second step fails the response is still 200, but `message` reads "Auth
  account cleanup is still required": remove the account in the Supabase dashboard, or its
  email address cannot be used again.
- **Deleting a user cascades widely.** `students`, `teachers` and `parents` all reference
  `users(id)` with `ON DELETE CASCADE`, so removing a user removes their profile and
  everything beneath it — enrollments, submissions, grades, attendance, invoices.
- **Role changes are not immediate.** `requireAuth` caches the app user for 60 seconds and
  nothing invalidates it, so a demotion can lag by up to a minute.
- **A password is never returned or stored by this module.** The audit trail records request
  bodies with passwords redacted. See [Audit Logs](audit-logs.module.md).
