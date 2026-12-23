# Enrollments Module

Membership of a student in a class. A small table with outsized consequences: it decides
what class content a student can see, and which students a teacher can see.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/enrollments` | admin, teacher, student | `list` |
| POST | `/api/enrollments` | **admin** | `create` |
| DELETE | `/api/enrollments/:id` | **admin** | `remove` |

**There is deliberately no update route.** An enrollment is created or removed; moving a
student between classes is a delete plus a create, which keeps the (student, class) pair
meaningful.

---

### `POST /api/enrollments`

```json
{
  "student_id": "22222222-2222-4222-8222-222222222222",
  "class_id": "44444444-4444-4444-8444-444444444444"
}
```

Both required UUIDs. The unique constraint prevents enrolling the same student twice in the
same class.

---

## Access control

| Caller | `GET /api/enrollments` returns |
| --- | --- |
| admin | every enrollment |
| teacher | enrollments for classes they are assigned to teach |
| student | only their own rows |

Writes are admin-only.

---

## Its role in access control

Two of the three access layers read this table, which is why it appears in almost every
authorization trace:

| Helper | Purpose | Failure status |
| --- | --- | --- |
| `getStudentClassIds(studentId)` | drives every student-facing list | — |
| `ensureTeacherHasStudentAccess(teacherId, studentId)` | teacher → class ids → is the student in any of them | 403 |
| `ensureStudentBelongsToClass(studentId, classId)` | guards writes (attendance, quiz attempts, grades) | **400** |

The last one returns **400, not 403**, deliberately: submitting work for a class you are not
in is malformed data rather than a permissions failure.

---

## Data model

Table `enrollments`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `student_id` | uuid | NOT NULL → `students(id)` CASCADE |
| `class_id` | uuid | NOT NULL → `classes(id)` CASCADE |
| `enrolled_at` | timestamptz | NOT NULL default `now()` |

**Unique:** `(student_id, class_id)`.

Note the timestamp column is **`enrolled_at`, not `created_at`**. The model is constructed
as `createCrudModel('enrollments', 'enrolled_at')` so default ordering uses the right
column — a detail worth remembering if you add a query here.

---

## Removing an enrollment does not remove history

Deleting an enrollment revokes visibility but leaves the data:

| Survives | Because |
| --- | --- |
| attendance | keyed by (student, class), not by enrollment |
| grades, submissions | keyed by (assignment, student) |
| quiz attempts | keyed by (quiz, student) |
| report cards | keyed by (student, class, term, year) |

Those rows remain and stay reachable to admins, but the student can no longer see the class
content they relate to.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure; the student or class does not exist (`23503`) |
| 403 | Non-admin attempting a write |
| 404 | Enrollment id does not exist |
| 409 | The student is already enrolled in that class |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/enrollments/enrollment.routes.js` | Routes |
| `src/modules/enrollments/enrollment.controller.js` | Role-branching list |
| `src/modules/enrollments/enrollment.model.js` | `getByStudentId`, `getByClassIds`, `isStudentEnrolledInClass` |
| `src/modules/enrollments/enrollment.validators.js` | `enrollmentCreateRules` |

---

## Gotchas

- **`enrolled_at`, not `created_at`.**
- **A student enrolled in no class sees empty lists everywhere** — the mirror image of a
  teacher with no `class_subjects`.
- **Enrollment is per class, not per subject.** A student enrolled in a class automatically
  sees all of that class's subjects.
- Approving leave uses the student's **most recent** enrollment to decide which class to mark
  excused; see [Leave Requests](leave-requests.module.md).
