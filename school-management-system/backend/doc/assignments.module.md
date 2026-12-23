# Assignments Module

Teacher-created work items belonging to a class-subject. Assignments anchor both
[Submissions](submissions.module.md) and [Grades](grades.module.md), and
`assignment.controller.js` is the canonical example of the role-branching list pattern used
throughout the backend.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/assignments` | admin, teacher, student | `list` |
| POST | `/api/assignments` | **teacher** | `create` |
| GET | `/api/assignments/:id` | admin, teacher, student | `getById` |
| PUT | `/api/assignments/:id` | teacher, admin | `update` |
| DELETE | `/api/assignments/:id` | teacher, admin | `remove` |

Only a teacher may create; admins may amend and delete but not author.

---

## The role-branching list pattern

`GET /api/assignments` is worth reading in full, because a dozen other controllers copy it:

```js
// admin — filters run in the database
if (role === 'admin') return assignmentModel.getAll(req.query);

// teacher — pre-scoped by assignment, then filtered in memory
const teacher       = await accessService.getTeacherProfile(appUser);
const classSubjects = await accessService.getTeacherClassSubjects(teacher.id);
const rows          = await assignmentModel.getByClassSubjectIds(ids(classSubjects));
return filterRows(rows, req.query);

// student — pre-scoped by enrolment, then filtered in memory
const student  = await accessService.getStudentProfile(appUser);
const classIds = await accessService.getStudentClassIds(student.id);
const csubs    = await classSubjectModel.getByClassIds(classIds);
const rows     = await assignmentModel.getByClassSubjectIds(ids(csubs));
return filterRows(rows, req.query);
```

Two consequences:

1. **Admin filtering and non-admin filtering use different engines.** The admin path builds
   `.eq()` predicates in PostgREST; the others compare with `String(a) === String(b)` in
   memory. Both skip the same reserved keys (`page`, `limit`, `sortBy`, `sortOrder`,
   `cursor`, `q`).
2. **Only the admin path paginates.** The teacher and student branches return a bare array
   regardless of `page`/`limit`.

---

### `POST /api/assignments`

```json
{
  "class_subject_id": "66666666-6666-4666-8666-666666666666",
  "title": "Chapter 4 Summary",
  "description": "Submit one page summarising the chapter.",
  "due_date": "2026-04-10T23:59:59.000Z"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `class_subject_id` | yes | UUID; **must be one the teacher is assigned to** |
| `title` | yes | non-empty |
| `description` | no | string |
| `due_date` | no | ISO-8601 date-time |
| `created_by` | no | accepted but **overwritten** with the authenticated teacher |

Ownership is checked by `accessService.ensureTeacherHasClassSubjectAccess` before the insert.

---

### `PUT /api/assignments/:id`

A teacher may only amend assignments under their own class-subjects. If the payload moves
the assignment to a **different** `class_subject_id`, access to the *new* target is checked
too — otherwise a teacher could relocate work into a colleague's class.

Admins skip both checks.

---

## Access control summary

| Caller | List | Read one | Create | Update / delete |
| --- | --- | --- | --- | --- |
| admin | all | any | ✗ | any |
| teacher | own class-subjects | own class-subjects (403 otherwise) | own class-subjects | own class-subjects |
| student | enrolled classes | enrolled classes (403 otherwise) | ✗ | ✗ |
| parent | ✗ | ✗ | ✗ | via the parent portal |

---

## Data model

Table `assignments`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `class_subject_id` | uuid | NOT NULL → `class_subjects(id)` CASCADE |
| `title` | text | NOT NULL |
| `description` | text | |
| `due_date` | timestamptz | nullable |
| `created_by` | uuid | → `teachers(id)` SET NULL |
| `created_at` | timestamptz | NOT NULL default `now()` |

There is **no `max_score` column**. Grades are absolute numbers with no denominator stored
here — see [Grades](grades.module.md).

---

## Side effects

Creating an assignment dispatches `notificationService.notifyAssignmentCreated`. It is
fire-and-forget: the notification failure is logged and the 201 is still returned.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure |
| 403 | Teacher acting on a class-subject they are not assigned to; student attempting a write |
| 404 | Assignment id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/assignments/assignment.routes.js` | Routes |
| `src/modules/assignments/assignment.controller.js` | Role-branching list, ownership stamping and re-checking |
| `src/modules/assignments/assignment.model.js` | `getByClassSubjectIds` |
| `src/modules/assignments/assignment.validators.js` | `assignmentCreateRules`, `assignmentUpdateRules` |

---

## Gotchas

- **`due_date` is a `timestamptz`.** A browser `datetime-local` value carries no offset, so
  it is stored as UTC — a deadline can end up shifted by the author's offset.
- **A null `due_date` means no deadline**, and nothing downstream treats it as overdue.
- **Deleting an assignment cascades to its submissions and grades.** There is no soft
  delete, and student work disappears with it.
- **`?page=1` on the teacher or student path** used to empty the result; `filterRows` now
  skips reserved keys, but the branch still returns an unpaginated array.
