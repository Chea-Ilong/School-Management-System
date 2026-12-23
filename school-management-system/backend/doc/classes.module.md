# Classes Module

Class records — the organisational unit students enrol into, timetables hang off, and report
cards are issued against.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/classes` | admin, teacher, student | `list` |
| POST | `/api/classes` | **admin** | `create` |
| GET | `/api/classes/:id` | admin, teacher, student | `getById` |
| PUT | `/api/classes/:id` | **admin** | `update` |
| DELETE | `/api/classes/:id` | **admin** | `remove` |

`/api/classes` is on the response-cache allowlist.

---

### `POST /api/classes`

```json
{
  "class_name": "Grade 8 - A",
  "grade_level": "8",
  "section": "A",
  "academic_year": "2026-2027",
  "homeroom_teacher_id": "56565656-5656-4656-8656-565656565656"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `class_name` | yes | non-empty |
| `academic_year` | yes | non-empty |
| `grade_level` | no | string, max 50 |
| `section` | no | string, max 50 |
| `homeroom_teacher_id` | no | UUID of a `teachers` row |

---

## Access control

| Caller | `GET /api/classes` returns |
| --- | --- |
| admin | every class |
| teacher | only classes they are assigned to teach, via `class_subjects` |
| student | only classes they are enrolled in, via `enrollments` |

Writes are admin-only. Note that a teacher's view is derived from **subject assignments**,
not from `homeroom_teacher_id`.

---

## Data model

Table `classes`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `class_name` | text | NOT NULL |
| `grade_level` | text | nullable |
| `section` | text | nullable |
| `academic_year` | text | NOT NULL |
| `homeroom_teacher_id` | uuid | → `teachers(id)` **SET NULL**, nullable |
| `created_at` | timestamptz | NOT NULL default `now()` |

**No unique constraint.** Two classes may share a name, grade, section and year — nothing
prevents accidental duplicates, and there is no natural key to deduplicate on.

---

## What a class owns

Deleting a class is the second-widest cascade in the schema:

```
classes
 ├─ class_subjects   → assignments → submissions, grades
 │                   → materials, quizzes → quiz_attempts
 │                   → timetable_entries, discussion_threads → messages
 ├─ enrollments
 ├─ attendance
 └─ report_cards     → report_card_entries
```

`announcements.class_id` and `calendar_events.class_id` are **SET NULL** instead, so a
class-targeted notice silently becomes school-wide rather than disappearing.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure — missing `class_name` or `academic_year` |
| 403 | Non-admin attempting a write |
| 404 | Class id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/classes/class.routes.js` | Routes |
| `src/modules/classes/class.controller.js` | Role-branching list |
| `src/modules/classes/class.model.js` | `getByIds` |
| `src/modules/classes/class.validators.js` | `classCreateRules`, `classUpdateRules` |

---

## Gotchas

- **`homeroom_teacher_id` grants no access.** It is descriptive; teaching access comes
  exclusively from `class_subjects`. A homeroom teacher with no subject assignment in the
  class cannot see its students.
- **Deleting a class destroys its academic history**, including report cards already
  published to parents.
- **`academic_year` is free text.** `"2026-2027"` and `"2026/27"` are different values with
  no normalisation, which breaks year-based filtering if entered inconsistently.
