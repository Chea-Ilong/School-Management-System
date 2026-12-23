# Teachers Module

Teacher profiles. Deliberately thin: what a teacher can *do* is determined entirely by their
[class-subject](class-subjects.module.md) assignments, not by anything stored here.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/teachers` | **admin** | `list` |
| POST | `/api/teachers` | **admin** | `create` |
| GET | `/api/teachers/:id` | admin, **teacher** | `getById` |
| PUT | `/api/teachers/:id` | **admin** | `update` |
| DELETE | `/api/teachers/:id` | **admin** | `remove` |

Note the asymmetry: the collection is admin-only, but any teacher may read any single
teacher record — there is no check that the caller is the subject of the record.

---

### `POST /api/teachers`

```json
{
  "user_id": "11111111-1111-4111-8111-111111111111",
  "teacher_code": "TCH-2001",
  "specialization": "Science",
  "phone": "+1-555-3030"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `user_id` | yes | UUID of an existing `users` row with role `teacher` |
| `teacher_code` | yes | non-empty, **unique** |
| `specialization` | no | string, max 150 |
| `phone` | no | string, max 50 |

There is **no `department` column** — the descriptive field is `specialization`.

---

## Why this thin module matters

`teachers.id` is the anchor for teacher scoping across the entire backend. The chain that
every teacher-scoped endpoint walks:

```
req.appUser
  → accessService.getTeacherProfile()      → teachers.id       (404 if no profile)
  → getTeacherClassSubjects(teacherId)     → class_subjects[]
  → getTeacherClassIds(teacherId)          → class_id[]
  → the resource, filtered by those ids
```

Everything a teacher sees is derived from that: students, assignments, materials,
submissions, grades, quizzes, quiz attempts, attendance, report cards, discussions, timetable
and leave requests.

**A teacher with zero `class_subjects` rows correctly sees nothing.** That is not a bug, and
it is the most common cause of "the teacher account looks empty".

---

## Data model

Table `teachers`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | **UNIQUE**, NOT NULL → `users(id)` CASCADE |
| `teacher_code` | text | **UNIQUE**, NOT NULL |
| `specialization` | text | |
| `phone` | text | |
| `created_at` | timestamptz | NOT NULL default `now()` |

`user_id` is unique, so a user has at most one teacher profile, and it is how the profile is
resolved from the authenticated identity (`teacherModel.getByUserId`).

---

## Referenced by

| Table | Column | On delete |
| --- | --- | --- |
| `class_subjects` | `teacher_id` (NOT NULL) | CASCADE |
| `classes` | `homeroom_teacher_id` | SET NULL |
| `assignments`, `materials`, `quizzes` | `created_by` | SET NULL |
| `attendance` | `marked_by` | SET NULL |
| `grades`, `quiz_attempts` | `graded_by` | SET NULL |
| `quiz_bank_questions` | `teacher_id` (NOT NULL) | CASCADE |

Deleting a teacher therefore **cascades away their class assignments and question bank**,
while leaving the content they authored in place with a null author.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure — missing `teacher_code`, malformed `user_id` |
| 403 | Non-admin attempting a write, or a student/parent reading `/:id` |
| 404 | Teacher id does not exist; or `getTeacherProfile` found no profile for the caller |
| 409 | `teacher_code` already in use, or the user already has a teacher profile |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/teachers/teacher.routes.js` | Routes |
| `src/modules/teachers/teacher.controller.js` | CRUD |
| `src/modules/teachers/teacher.model.js` | `getByUserId` |
| `src/shared/access/access.service.js` | `getTeacherProfile`, `getTeacherClassIds`, `ensureTeacherHas*Access` |
| `src/modules/teachers/teacher.validators.js` | `teacherCreateRules`, `teacherUpdateRules` |

---

## Gotchas

- **`specialization`, not `department`.** A payload using `department` is silently ignored
  as an unknown column, and omitting `teacher_code` fails validation.
- **`homeroom_teacher_id` on a class grants no access.** It is descriptive only; teaching
  access comes exclusively from `class_subjects`.
- **Reassigning a `class_subjects.teacher_id` transfers access immediately** to every
  assignment, material, quiz and discussion thread beneath it.
- **`getTeacherProfile` throws 404, not 403**, when the caller has no `teachers` row — which
  is what a user with role `teacher` but no profile will hit on every teacher-scoped route.
