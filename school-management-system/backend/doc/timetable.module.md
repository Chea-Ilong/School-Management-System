# Timetable Module

Recurring weekly period slots for a class-subject. A timetable entry is a repeating
**template** — a day of the week plus a time range — not a dated occurrence.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/timetable` | admin, teacher, student | `list` |
| POST | `/api/timetable` | **admin** | `create` |
| GET | `/api/timetable/:id` | admin, teacher, student | `getById` |
| PUT | `/api/timetable/:id` | **admin** | `update` |
| DELETE | `/api/timetable/:id` | **admin** | `remove` |

The path is **`/api/timetable`** (singular) while the table is `timetable_entries`.

Parents read a child's timetable through
`GET /api/parents/students/:studentId/timetable`.

---

### `POST /api/timetable`

```json
{
  "class_subject_id": "66666666-6666-4666-8666-666666666666",
  "day_of_week": 1,
  "start_time": "08:30:00",
  "end_time": "09:30:00",
  "room": "201",
  "period_label": "Period 1"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `class_subject_id` | yes | UUID |
| `day_of_week` | yes | integer **1–7** |
| `start_time` | yes | `HH:MM` or `HH:MM:SS` |
| `end_time` | yes | `HH:MM` or `HH:MM:SS`, must be after `start_time` |
| `room` | no | string, at most 120 characters |
| `period_label` | no | string, at most 120 characters |

---

## Access control

| Caller | Sees |
| --- | --- |
| admin | every entry |
| teacher | entries for class-subjects they teach |
| student | entries for class-subjects of classes they are enrolled in |

Writes are admin-only — a teacher cannot reschedule their own lesson.

---

## Data model

Table `timetable_entries`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `class_subject_id` | uuid | NOT NULL → `class_subjects(id)` CASCADE |
| `day_of_week` | integer | NOT NULL, **CHECK between 1 and 7** |
| `start_time` | time | NOT NULL |
| `end_time` | time | NOT NULL |
| `room` | text | nullable |
| `period_label` | text | nullable |

**CHECK:** `end_time > start_time`.
**Unique:** `(class_subject_id, day_of_week, start_time, end_time)`.

Times are SQL `time` values: wall-clock, **no date and no timezone**. They mean "08:30 in
the school's local day" and are never converted.

---

## `day_of_week` is 1-based

| Value | Day |
| --- | --- |
| 1 | Monday |
| … | … |
| 7 | Sunday |

JavaScript's `Date.getDay()` is **0-based with Sunday = 0**. Passing it straight through
produces a 400 for Sunday and shifts every other day by one — the most common bug in this
module.

---

## Overlaps are not prevented

The unique constraint stops an *exact* duplicate slot, but nothing stops overlapping ones:

```
08:00–09:00  Monday  class-subject A   ✅ accepted
08:30–09:30  Monday  class-subject A   ✅ also accepted — overlapping
```

Nor does anything prevent the same teacher or room being double-booked across different
class-subjects. Timetable conflict detection is not implemented at any layer.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | `day_of_week` outside 1–7; malformed time; `end_time` not after `start_time`, also when an update sends only one of them |
| 403 | Non-admin attempting a write |
| 404 | Entry id does not exist |
| 409 | An identical slot already exists |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/timetable/timetableEntry.routes.js` | Routes |
| `src/modules/timetable/timetableEntry.controller.js` | Role-branching list |
| `src/modules/timetable/timetableEntry.model.js` | `getByClassSubjectIds` |
| `src/modules/timetable/timetableEntry.validators.js` | `timetableEntryCreateRules`, `timetableEntryUpdateRules` |

---

## Gotchas

- **1-based days**, as above.
- **Entries are independent of the calendar.** A holiday in
  [Calendar Events](calendar-events.module.md) does not suppress the recurring slot; the two
  systems do not interact.
- **`timetableEntryController.list` calls `getAll()` with no arguments** and filters entirely
  in memory, so query filters are applied after the whole table is fetched.
- Deleting the class-subject cascades its timetable entries away.
