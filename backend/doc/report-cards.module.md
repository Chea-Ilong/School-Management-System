# Report Cards Module

Per-term academic summaries. A report card is **generated** from data already in the system,
reviewed as a draft, then **published** to make it visible to the student and their parents.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/report-cards` | admin, teacher, student | `list` |
| POST | `/api/report-cards` | **admin** | `generate` |
| GET | `/api/report-cards/transcript/:studentId` | admin, teacher, student | `transcript` |
| GET | `/api/report-cards/:id` | admin, teacher, student | `getById` |
| PUT | `/api/report-cards/:id/publish` | **admin** | `publish` |

`/transcript/:studentId` is registered **before** `/:id` so the literal segment wins.

Parents read a child's cards through `GET /api/parents/students/:studentId/report-cards`.

---

### `POST /api/report-cards` — generation

```json
{
  "student_id": "22222222-2222-4222-8222-222222222222",
  "class_id": "44444444-4444-4444-8444-444444444444",
  "term_label": "Term 1",
  "academic_year": "2026-2027",
  "teacher_comment": "Strong progress this term."
}
```

Everything else is **derived**, not supplied:

| Derived value | Source |
| --- | --- |
| `coursework_average` per class-subject | [Grades](grades.module.md) for assignments in that class-subject |
| `quiz_average` per class-subject | the latest graded [attempt](quizzes.module.md) of each quiz |
| `overall_score` per class-subject | 60% coursework, 40% quizzes; if only one exists it counts fully |
| `letter_grade` | banded from `overall_score` |
| `overall_average` | across all entries |
| `attendance_rate` | (present + half of late) ÷ all [attendance](attendance.module.md) rows for that student and class |

One `report_card_entries` row is written per class-subject in the class, and the parent card
carries the aggregate.

**Regeneration replaces rather than duplicates.** The unique natural key
`(student_id, class_id, term_label, academic_year)` is looked up first
(`reportCardModel.getByNaturalKey`); entries are replaced wholesale via
`reportCardEntryModel.replaceForReportCard`. It also sets the card **back to `draft`**, so a
published card disappears from the student's view until it is published again. The response is
201 for a new card and 200 for a regenerated one.

---

### Draft vs. published

A generated card starts as `draft`:

| Caller | Sees drafts | Sees published |
| --- | --- | --- |
| admin | ✅ | ✅ |
| teacher | ✅ (their classes) | ✅ |
| student | **✗** | ✅ (own only) |
| parent | **✗** | ✅ (linked children) |

The student and parent paths call `reportCardModel.getByStudentId(studentId, 'published')`, so
drafts are filtered in the query, not in the response.

`PUT /:id/publish` flips the status, stamps `published_at`, and stores the optional
`admin_comment`:

```json
{ "admin_comment": "Approved for the parent portal." }
```

There is no un-publish route.

---

### `GET /api/report-cards/transcript/:studentId`

A student's published history across terms and years, with entries hydrated. Subject to the
same per-role scoping as the list — a student may only request their own id.

---

## Data model

### `report_cards`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `student_id` | uuid | NOT NULL → `students` CASCADE |
| `class_id` | uuid | NOT NULL → `classes` CASCADE |
| `term_label` | text | NOT NULL |
| `academic_year` | text | NOT NULL |
| `status` | text | NOT NULL default `draft`, CHECK `draft` \| `published` |
| `overall_average` | numeric(7,2) | NOT NULL default 0 |
| `attendance_rate` | numeric(7,2) | nullable |
| `teacher_comment`, `admin_comment` | text | |
| `generated_by` | uuid | → `users` SET NULL |
| `published_at` | timestamptz | nullable |

**Unique:** `(student_id, class_id, term_label, academic_year)`.

### `report_card_entries`

| Column | Type | Constraints |
| --- | --- | --- |
| `report_card_id` | uuid | NOT NULL → `report_cards` CASCADE |
| `class_subject_id` | uuid | NOT NULL → `class_subjects` CASCADE |
| `coursework_average`, `quiz_average` | numeric(7,2) | nullable |
| `overall_score` | numeric(7,2) | NOT NULL default 0 |
| `letter_grade` | text | nullable |
| `remarks` | text | nullable |

**Unique:** `(report_card_id, class_subject_id)`.

---

## A report card is a snapshot

The numbers are computed **at generation time and frozen**. A grade changed afterwards does
not alter an existing card until it is regenerated. That is deliberate — a published card is
a record of what was reported — but it means "the grade shows 85 but the report says 78" is
expected behaviour, not a bug.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure; student not enrolled in the class |
| 403 | Student requesting another student's card or transcript; non-admin generating or publishing |
| 404 | Report card id does not exist |
| 409 | Not reachable via the API — regeneration updates in place |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/report-cards/reportCard.routes.js` | Routes; `/transcript/:studentId` before `/:id` |
| `src/modules/report-cards/reportCard.controller.js` | Generation, hydration, publishing, transcript |
| `src/modules/report-cards/reportCard.model.js` | `getByStudentId`, `getByClassIds`, `getByNaturalKey` |
| `src/modules/report-cards/reportCardEntry.model.js` | `getByReportCardIds`, `replaceForReportCard` |
| `src/modules/report-cards/reportCard.validators.js` | `reportCardGenerateRules`, `reportCardPublishRules` |
| `src/shared/validation/rules.js` | `studentTranscriptRules` |

---

## Gotchas

- **Publishing is one-way**, except that regenerating a card turns it back into a draft.
- **Generation needs data to average.** A term with no grades and no quiz attempts produces
  a card of zeroes rather than an error.
- **An excused day lowers `attendance_rate`.** It counts in the total but not as present, so
  approving leave has the same effect on the rate as an absence.
- **Admin generates, not the teacher.** `teacher_comment` is supplied in the generate
  payload rather than written by the teacher through their own endpoint.
- The paginated admin list returns `{ rows, meta }`; the hydration step goes through
  `mapPaginatedRows` so both shapes work.
