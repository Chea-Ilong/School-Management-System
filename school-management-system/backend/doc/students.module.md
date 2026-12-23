# Students Module

Student profiles, plus two read-only subresources exposing a single student's attendance and
grades. A `students` row is the academic identity; the login lives on the linked
`users` row ([Users](users.module.md)).

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/students/:id/attendance` | admin, teacher, student | `attendanceController.getByStudentId` |
| GET | `/api/students/:id/grades` | admin, teacher, student | `gradeController.getByStudentId` |
| GET | `/api/students` | admin, teacher | `studentController.list` |
| POST | `/api/students` | **admin** | `studentController.create` |
| GET | `/api/students/:id` | admin, teacher, student | `studentController.getById` |
| PUT | `/api/students/:id` | **admin** | `studentController.update` |
| DELETE | `/api/students/:id` | **admin** | `studentController.remove` |

The subresource routes are registered **before** `/:id` so they are reachable.

All writes are admin-only. The role list on a read route is only the coarse gate; the real
restriction is the row-level check below.

---

## Access control

### `GET /api/students`

| Caller | Sees |
| --- | --- |
| admin | every student, with query filters applied in the database |
| teacher | only students enrolled in classes they are assigned to teach |

The teacher branch runs `studentModel.getByClassIds(classIds)`, which joins through
`enrollments` using an inner embed and de-duplicates, since a student in two of the
teacher's classes would otherwise appear twice.

### Single student

All single-student access flows through
`accessService.ensureAppUserCanAccessStudent(appUser, studentId)`:

| Caller | Rule | Failure |
| --- | --- | --- |
| admin | unrestricted | — |
| teacher | student must be enrolled in one of the teacher's classes | 403 |
| parent | student must be linked via `student_parents` | 403 |
| student | must be their own record | 403 |

A teacher with **no** `class_subjects` rows gets 403 with "Teachers do not have any assigned
classes" rather than an empty result — the distinction is deliberate.

---

### `POST /api/students`

```json
{
  "user_id": "33333333-3333-4333-8333-333333333333",
  "student_code": "STU-1009",
  "date_of_birth": "2012-09-18",
  "gender": "female",
  "phone": "+1-555-2000",
  "address": "14 Elm Street"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `user_id` | yes | UUID of an existing `users` row |
| `student_code` | yes | non-empty, **unique across all students** |
| `date_of_birth` | no | `YYYY-MM-DD` |
| `gender`, `phone`, `address` | no | strings |

This endpoint does **not** create a login. The `users` row must already exist, with role
`student`. The usual sequence is: `POST /api/users` → `POST /api/students`.

---

### `GET /api/students/:id/attendance` and `/grades`

Both are role-scoped exactly like `GET /api/students/:id`, and both accept the same
query-string filters as their parent resource (applied in memory via `filterRows`).

They exist so a student can read their own record without being granted access to the
collection endpoints, which are admin/teacher-only.

---

## Data model

Table `students`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | **UNIQUE**, NOT NULL → `users(id)` CASCADE |
| `student_code` | text | **UNIQUE**, NOT NULL |
| `date_of_birth` | date | |
| `gender` | text | free text, no CHECK |
| `phone` | text | |
| `address` | text | |
| `created_at` | timestamptz | NOT NULL default `now()` |

`user_id` is unique, so a user can have at most one student profile. It is also how the
profile is found from the authenticated identity (`studentModel.getByUserId`).

---

## What a student is connected to

Deleting a student cascades through a large part of the schema:

```
students
 ├─ enrollments        → and therefore class membership
 ├─ attendance
 ├─ submissions
 ├─ grades
 ├─ quiz_attempts
 ├─ report_cards        → report_card_entries
 ├─ student_parents     → the parent link
 └─ leave_requests      (student_id)
```

There is no soft delete. Removing a student is irreversible and takes their academic history
with it.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure; `user_id` not a UUID |
| 403 | Teacher/student/parent reaching a record outside their scope |
| 404 | Student id does not exist |
| 409 | `student_code` already in use, or the `users` row already has a student profile |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/students/student.routes.js` | Routes; subresources declared before `/:id` |
| `src/modules/students/student.controller.js` | Role-branching list, scoped reads |
| `src/modules/students/student.model.js` | `getByUserId`, `getByClassIds` (enrollment join, de-duplicated) |
| `src/shared/access/access.service.js` | `ensureAppUserCanAccessStudent`, `ensureStudentOwnsRecord` |
| `src/modules/students/student.validators.js` | `studentCreateRules`, `studentUpdateRules` |

---

## Gotchas

- **Route order.** `/:id/attendance` and `/:id/grades` must stay before `/:id`.
- **`student_code` collisions surface as 409**, mapped from Postgres `23505`.
- **A student with no enrollment sees nothing** across assignments, materials, quizzes and
  discussions — everything student-facing is derived from `enrollments`.
- **`gender` has no CHECK constraint**; any string is accepted.
- Creating the profile does not grant a login, and deleting the profile does not delete the
  `users` row or the Supabase Auth account.
