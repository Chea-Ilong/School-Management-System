# Leave Requests Module

Absence requests raised by a student, parent or staff member and reviewed by an admin.

This is the only workflow that **mutates another module's records**: approving a request
writes `excused` rows into [Attendance](attendance.module.md).

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/leave-requests` | admin, parent, student, teacher | `list` — scoped per role |
| POST | `/api/leave-requests` | admin, parent, student, teacher | `create` |
| GET | `/api/leave-requests/:id` | requester, parent of the student, admin | `getById` |
| PUT | `/api/leave-requests/:id` | **admin only** | `update` (review) |
| DELETE | `/api/leave-requests/:id` | requester, parent of the student, admin | `remove` |

---

## Two people per request

`user_id` and `student_id` are different columns describing different people:

| Column | Meaning |
| --- | --- |
| `user_id` | the **requester** — who filed it (always the authenticated caller for non-admins) |
| `student_id` | the **subject** — whose attendance is affected (nullable) |

A student filing for themselves sets both. A parent filing for a child sets `user_id` to
themselves and `student_id` to the child. A teacher filing their own leave sets `user_id`
only, leaving `student_id` null.

---

## Access control

### List scoping

| Caller | Sees |
| --- | --- |
| admin | every request |
| parent | requests where `user_id` is theirs |
| student | requests where `user_id` is theirs |
| teacher | their own requests **plus** those of students enrolled in classes they are assigned to |

The teacher branch resolves teacher → class IDs → enrolled student IDs, then unions their
own rows with rows for those students, de-duplicating by id.

### Single-row access

`accessService.ensureCanAccessLeaveRequest` allows: the admin, the requester
(`user_id === appUser.id`), or a parent linked to the named `student_id`. Everything else is
**403**.

---

### `POST /api/leave-requests`

```json
{
  "student_id": "22222222-2222-4222-8222-222222222222",
  "start_date": "2026-09-01",
  "end_date": "2026-09-05",
  "reason": "Hospital admission",
  "doctor_note_url": "https://notes.example.com/abc"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `start_date`, `end_date` | yes | `YYYY-MM-DD`; DB CHECK requires `end_date >= start_date` |
| `reason` | yes | string, **min 5 characters** |
| `student_id` | no | UUID; must be one the caller may file for |
| `doctor_note_url` | no | valid URL |
| `user_id` | no | **ignored for non-admins** |
| `status` | no | **ignored for non-admins** |

**Server-side enforcement:**

- `ensureCanFileLeaveForStudent` — a parent may file only for a linked child, a student only
  for themselves, an admin for anyone. Otherwise **403**.
- `user_id` is forced to the caller (admins may override).
- `status` is forced to `pending` (admins may override). A requester cannot self-approve.
- `reviewed_by` and `reviewed_at` are stripped from the payload.

---

### `PUT /api/leave-requests/:id` — review

Admin-only. **Only two fields are accepted:**

```json
{ "status": "rejected", "review_comment": "Insufficient supporting documentation." }
```

Everything else — dates, `student_id`, `reason`, `doctor_note_url` — is immutable after
creation. `reviewed_by` and `reviewed_at` are stamped from the authenticated reviewer.

`reason` belongs to the **requester**; `review_comment` belongs to the **reviewer**. They
are separate columns precisely so a rejection note cannot destroy the original
justification.

---

## Approval writes attendance

When `status` becomes `approved` and the request names a `student_id`,
`patchExcusedAttendance(studentId, startDate, endDate)` runs:

1. Find the student's **most recent** enrollment to determine which class to mark.
2. Enumerate every calendar date from `start_date` to `end_date` inclusive.
3. For each date: update the existing `attendance` row to
   `{ status: 'excused', marked_by: null }`, or insert one if none exists.

This is the **only** path that produces `excused` attendance — the attendance validator
refuses that value from a client.

---

## Data model

Table `leave_requests`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | NOT NULL → `users` CASCADE — the requester |
| `student_id` | uuid | → `students` CASCADE, nullable — the subject |
| `start_date`, `end_date` | date | NOT NULL |
| `reason` | text | NOT NULL |
| `doctor_note_url` | text | |
| `status` | text | NOT NULL default `pending`, CHECK `pending` \| `approved` \| `rejected` |
| `review_comment` | text | nullable — the reviewer's note |
| `reviewed_by` | uuid | → `users` SET NULL |
| `reviewed_at` | timestamptz | |

**CHECK:** `end_date >= start_date`.

`review_comment` was added by
`db/migrations/2026-07-26_add_leave_review_comment.sql` and is also present in
`schema.sql`, since a fresh install applies only the latter.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure (`reason` under 5 chars, malformed date) |
| 403 | Filing for a student the caller is not responsible for; reading or deleting another family's request; non-admin attempting `PUT` |
| 404 | Request id does not exist |
| 500 | `end_date < start_date` — the CHECK fires and code `23514` is unmapped |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/leave-requests/leaveRequest.routes.js` | Routes; `PUT` is admin-only |
| `src/modules/leave-requests/leaveRequest.controller.js` | Scoped list, guarded create, review whitelist |
| `src/modules/leave-requests/leaveRequest.service.js` | `listForTeacher`, `excuseAttendance` |
| `src/shared/access/access.service.js` | `ensureCanAccessLeaveRequest`, `ensureCanFileLeaveForStudent` |
| `src/modules/leave-requests/leaveRequest.validators.js` | `leaveRequestCreateRules` |

---

## Gotchas

- **Approval uses the student's most recent enrollment only.** A student in several classes
  is excused in exactly one of them.
- **`patchExcusedAttendance` is unbounded and untransacted.** It performs two round-trips per
  date with no cap on the range, so a very long request is slow and can fail part-way
  through, leaving some days rewritten and others not.
- **Weekends and holidays are not skipped.** Every calendar date in the range is marked.
- **`PUT` cannot revert side effects.** Flipping an approved request back to `pending` does
  not restore the attendance rows it overwrote.
- Creation dispatches `notificationService.notifyLeaveRequested` (fire-and-forget).
