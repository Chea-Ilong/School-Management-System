# Announcements Module

School-wide notices, optionally narrowed to a role or a class.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/announcements` | admin, teacher, student | `list` |
| POST | `/api/announcements` | **admin** | `create` |
| GET | `/api/announcements/:id` | admin, teacher, student | `getById` |
| PUT | `/api/announcements/:id` | **admin** | `update` |
| DELETE | `/api/announcements/:id` | **admin** | `remove` |

**Parents have no access to this route.** They read a child's announcements through
`GET /api/parents/students/:studentId/announcements`.

`/api/announcements` is on the response-cache allowlist.

---

### `POST /api/announcements`

```json
{
  "title": "Library opening hours",
  "content": "The library will open at 08:00 from Monday.",
  "target_role": "student",
  "class_id": null
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `title` | yes | non-empty |
| `content` | yes | non-empty |
| `target_role` | no | **`admin` \| `teacher` \| `student`** — nullable |
| `class_id` | no | UUID, nullable |
| `posted_by` | no | accepted but **overwritten** with the authenticated admin |

---

## Targeting

Two independent, optional dimensions:

| `target_role` | `class_id` | Audience |
| --- | --- | --- |
| null | null | everyone |
| `student` | null | all students |
| null | a class | everyone connected to that class |
| `student` | a class | students in that class |

`announcementModel.getVisible` resolves what a caller may see from their role and class
membership.

### `parent` is not a valid target

The CHECK constraint allows only `admin`, `teacher` and `student`:

```sql
target_role text null check (target_role in ('admin', 'teacher', 'student'))
```

Sending `target_role: 'parent'` fails at the database. Because `normalizeError` has **no
mapping for check-violation `23514`**, it surfaces as an opaque **500** rather than a helpful
400 — a known rough edge.

To reach parents, either publish school-wide (null target) or rely on the parent portal.

---

## Data model

Table `announcements`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `title` | text | NOT NULL |
| `content` | text | NOT NULL |
| `target_role` | text | nullable, CHECK `admin` \| `teacher` \| `student` |
| `class_id` | uuid | → `classes(id)` **SET NULL**, nullable |
| `posted_by` | uuid | → `users(id)` SET NULL |
| `created_at` | timestamptz | NOT NULL default `now()` |

---

## Side effects

Creation dispatches `notificationService.notifyAnnouncementCreated` (fire-and-forget), which
fans out notifications to the audience.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Missing `title` or `content` |
| 403 | Non-admin attempting a write; a parent calling the route at all |
| 404 | Announcement id does not exist |
| 500 | `target_role: 'parent'` — CHECK violation, unmapped |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/announcements/announcement.routes.js` | Routes |
| `src/modules/announcements/announcement.controller.js` | Visibility resolution, `posted_by` stamping |
| `src/modules/announcements/announcement.model.js` | `getVisible` |
| `src/modules/announcements/announcement.validators.js` | `announcementCreateRules`, `announcementUpdateRules` |

---

## Gotchas

- **`target_role: 'parent'` → 500.** See above.
- **Deleting the target class widens the notice.** `class_id` is `SET NULL`, so a
  class-specific announcement silently becomes school-wide rather than disappearing.
- **Only admins publish.** A teacher cannot announce to their own class; they would use a
  [discussion thread](discussions.module.md) instead.
