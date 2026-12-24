# Calendar Events Module

Dated school events — exams, meetings, holidays, deadlines and activities — optionally
narrowed to a role or a class.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/calendar-events` | admin, teacher, student | `list` |
| POST | `/api/calendar-events` | **admin** | `create` |
| GET | `/api/calendar-events/:id` | admin, teacher, student | `getById` |
| PUT | `/api/calendar-events/:id` | **admin** | `update` |
| DELETE | `/api/calendar-events/:id` | **admin** | `remove` |

Parents read a child's calendar through
`GET /api/parents/students/:studentId/calendar-events`.

---

### `POST /api/calendar-events`

```json
{
  "title": "Science Midterm",
  "description": "Covers units 1–4.",
  "event_type": "exam",
  "starts_at": "2026-04-15T09:00:00.000Z",
  "ends_at": "2026-04-15T10:30:00.000Z",
  "location": "Room 201",
  "class_id": "44444444-4444-4444-8444-444444444444",
  "target_role": "student"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `title` | yes | non-empty |
| `event_type` | yes | `class` \| `exam` \| `meeting` \| `holiday` \| `deadline` \| `activity` |
| `starts_at` | yes | ISO-8601 date-time |
| `ends_at` | yes | ISO-8601, **must not precede `starts_at`** |
| `description` | no | string, at most 2000 characters |
| `location` | no | string, at most 200 characters |
| `class_id` | no | UUID, nullable |
| `target_role` | no | `admin` \| `teacher` \| `student` \| `parent`, nullable |

---

## Targeting

Identical to [Announcements](announcements.module.md): optional `target_role` and optional
`class_id`, both null meaning school-wide. `calendarEventModel.getVisible` resolves
visibility from the caller's role and class membership.

Parents see events through the parent portal: everything their child can see, plus events with
`target_role: 'parent'`.

---

## Data model

Table `calendar_events`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `title` | text | NOT NULL |
| `description` | text | nullable |
| `event_type` | text | NOT NULL, CHECK — six values above |
| `starts_at` | timestamptz | NOT NULL |
| `ends_at` | timestamptz | NOT NULL |
| `location` | text | nullable |
| `class_id` | uuid | → `classes(id)` SET NULL, nullable |
| `target_role` | text | nullable, CHECK `admin` \| `teacher` \| `student` \| `parent` |
| `created_by` | uuid | → `users(id)` SET NULL |

**CHECK:** `ends_at >= starts_at`.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Missing title; invalid `event_type` or `target_role`; malformed timestamps; `ends_at` before `starts_at` |
| 403 | Non-admin attempting a write |
| 404 | Event id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/calendar-events/calendarEvent.routes.js` | Routes |
| `src/modules/calendar-events/calendarEvent.controller.js` | Visibility resolution |
| `src/modules/calendar-events/calendarEvent.model.js` | `getVisible` |
| `src/modules/calendar-events/calendarEvent.validators.js` | `calendarEventCreateRules`, `calendarEventUpdateRules` |

---

## Gotchas

- **`starts_at` / `ends_at` are `timestamptz`.** A `datetime-local` input carries no offset,
  so it is stored as UTC and can display shifted by the author's offset. This is the same
  class of bug as assignment `due_date`.
- **A holiday event does not suppress the [timetable](timetable.module.md).** The recurring
  slots still exist; nothing reconciles the two.
- **The list does not paginate.** `page`, `limit` and `sortBy` are ignored.
- Deleting the target class sets `class_id` to null, widening the event to school-wide.
