# Class Subjects Module

The join of **class × subject × teacher**. This is the most load-bearing table in the
backend: it is what makes a teacher "the teacher of" something, and almost every
teacher-scoped or student-scoped query resolves through it.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/class-subjects` | admin, teacher, student | `list` |
| POST | `/api/class-subjects` | **admin** | `create` |
| GET | `/api/class-subjects/:id` | admin, teacher, student | `getById` |
| PUT | `/api/class-subjects/:id` | **admin** | `update` |
| DELETE | `/api/class-subjects/:id` | **admin** | `remove` |

---

### `POST /api/class-subjects`

```json
{
  "class_id": "44444444-4444-4444-8444-444444444444",
  "subject_id": "45454545-4545-4545-8545-454545454545",
  "teacher_id": "56565656-5656-4656-8656-565656565656"
}
```

All three are required UUIDs. `teacher_id` is **NOT NULL** — a class-subject always has an
owner.

---

## Why it is central

Assignments, materials, quizzes, timetable entries and discussion threads all hang off
`class_subject_id` rather than off a class or a teacher directly. Everything follows from
that:

| Question | Resolved by |
| --- | --- |
| May this teacher touch this resource? | a `class_subjects` row with their `teacher_id` and this `id` |
| May this student see this resource? | is the student enrolled in this row's `class_id`? |
| Which resources does this teacher own? | `getByTeacherId(teacherId)` → ids → `getByClassSubjectIds` |
| Which resources can this student see? | `getStudentClassIds` → `getByClassIds` → ids |

The helpers live in `accessService`:

| Helper | Used by |
| --- | --- |
| `ensureTeacherHasClassSubjectAccess` | assignments, materials, quizzes, attempts, discussions |
| `ensureStudentHasClassSubjectAccess` | student reads |
| `ensureAppUserCanAccessClassSubject` | the role-dispatching entry point most controllers call |

**Reassigning `teacher_id` on one row silently transfers access** to every assignment,
material, quiz and thread beneath it — both granting it to the new teacher and revoking it
from the old one.

---

## Access control

| Caller | `GET /api/class-subjects` returns |
| --- | --- |
| admin | every row |
| teacher | rows where `teacher_id` is theirs |
| student | rows whose `class_id` is one they are enrolled in |

Writes are admin-only.

---

## Data model

Table `class_subjects`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `class_id` | uuid | NOT NULL → `classes(id)` CASCADE |
| `subject_id` | uuid | NOT NULL → `subjects(id)` CASCADE |
| `teacher_id` | uuid | **NOT NULL** → `teachers(id)` CASCADE |
| `created_at` | timestamptz | NOT NULL default `now()` |

**Unique:** `(class_id, subject_id)`.

That constraint means **one teacher per subject per class**. Assigning a second teacher to
the same pairing fails with 409 — it must be an update. There is no co-teaching model.

---

## Cascade behaviour

Because `teacher_id` is NOT NULL with `ON DELETE CASCADE`, **deleting a teacher deletes
their class-subject rows**, and with them every assignment, material, quiz, timetable entry
and discussion thread attached — along with the submissions and grades beneath those
assignments.

Deleting a teacher is therefore far more destructive than it appears. Reassigning their rows
first preserves the content.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure; a referenced class, subject or teacher does not exist (`23503`) |
| 403 | Non-admin attempting a write |
| 404 | Class-subject id does not exist |
| 409 | That (class, subject) pairing already exists |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/class-subjects/classSubject.routes.js` | Routes |
| `src/modules/class-subjects/classSubject.controller.js` | Role-branching list |
| `src/modules/class-subjects/classSubject.model.js` | `getByTeacherId`, `getByClassIds` |
| `src/shared/access/access.service.js` | The `ensure*ClassSubjectAccess` family |

---

## Gotchas

- **A teacher with zero rows here sees nothing anywhere.** Not an error — the most common
  cause of an apparently broken teacher account.
- **One teacher per (class, subject).** Co-teaching requires a schema change.
- **Deleting a subject or a teacher cascades through this table** into all the teaching
  content beneath it.
- **`homeroom_teacher_id` on a class is unrelated** and grants no access.
