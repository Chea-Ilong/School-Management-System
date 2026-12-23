# Grades Module

Per-assignment scores. One row per (assignment, student), written by the teacher who owns
the assignment's class-subject.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/grades` | admin, teacher | `list` |
| POST | `/api/grades` | **teacher** | `create` |
| PUT | `/api/grades/:id` | teacher, admin | `update` |

**Students do not read grades here.** There is no student role on any route in this module.
A student reads their own grades through `GET /api/students/:id/grades`, and a parent
through `GET /api/parents/students/:studentId/grades`.

There is no delete route — a grade is corrected by updating it.

---

### `POST /api/grades`

```json
{
  "assignment_id": "55555555-5555-4555-8555-555555555555",
  "student_id": "22222222-2222-4222-8222-222222222222",
  "score": 92,
  "feedback": "Clear work and correct final answers."
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `assignment_id` | yes | UUID; must belong to a class-subject the teacher is assigned to |
| `student_id` | yes | UUID; the student must be enrolled in the relevant class |
| `score` | yes | numeric |
| `feedback` | no | string |
| `graded_by` | no | accepted but **overwritten** with the authenticated teacher |

---

## Access control

| Caller | List | Create | Update |
| --- | --- | --- | --- |
| admin | all grades | ✗ | any |
| teacher | grades for assignments under their class-subjects | own class-subjects only | own class-subjects only |
| student, parent | ✗ (use the subresource endpoints) | ✗ | ✗ |

Creation performs two row-level checks: the teacher owns the assignment's class-subject, and
the student is enrolled in that class.

---

## Data model

Table `grades`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `assignment_id` | uuid | NOT NULL → `assignments(id)` CASCADE |
| `student_id` | uuid | NOT NULL → `students(id)` CASCADE |
| `score` | numeric(5,2) | **NOT NULL** |
| `feedback` | text | nullable |
| `graded_by` | uuid | → `teachers(id)` SET NULL |
| `created_at` | timestamptz | NOT NULL default `now()` |

**Unique:** `(assignment_id, student_id)`.

### There is no maximum score

`numeric(5,2)` permits up to **999.99**, and there is:

- no CHECK constraint bounding `score`,
- no `max_score` on the grade,
- no `max_score` on the assignment.

Scores are percentages **by convention only**. Nothing rejects `score: 5000` other than the
column precision, and report-card averaging assumes the convention holds.

This is unlike [quiz attempts](quizzes.module.md), which do carry an explicit `max_score`
computed from the quiz.

---

## Side effects

Creating a grade dispatches `notificationService.notifyGradePosted` (fire-and-forget), so
the student sees a notification of type `academic`.

---

## Downstream consumers

| Consumer | Uses grades for |
| --- | --- |
| [Report Cards](report-cards.module.md) | `coursework_average` per class-subject |
| [Analytics](analytics.module.md) | `grade-distributions`, `top-performing-students` |
| [Students](students.module.md) / [Parents](parents.module.md) | the per-student grade views |

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure, or the student is not enrolled in the assignment's class |
| 403 | Teacher grading an assignment outside their class-subjects; student or parent calling the route |
| 404 | Grade or assignment id does not exist |
| 409 | A grade already exists for that (assignment, student) — use `PUT` |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/grades/grade.routes.js` | Routes |
| `src/modules/grades/grade.controller.js` | Role-branching list, `getByStudentId`, ownership checks |
| `src/modules/grades/grade.model.js` | `getByStudentId` and assignment joins |
| `src/modules/grades/grade.validators.js` | `gradeCreateRules`, `gradeUpdateRules` |

---

## Gotchas

- **Re-grading is a `PUT`.** A second `POST` for the same pair returns 409 from the unique
  constraint.
- **Quiz results are not grades.** They live in `quiz_attempts` and never appear in this
  table; a report card averages the two separately.
- **`score` is unbounded in practice** — validate at the UI if a percentage is intended.
- **A grade survives its submission.** Grades key off the assignment and student, not off a
  submission row, so a student can be graded without ever submitting.
