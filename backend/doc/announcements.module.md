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
| `target_role` | no | `admin` \| `teacher` \| `student` \| `parent` — nullable |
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

### Reaching parents

`target_role: 'parent'` is for parents only. They have no direct access to this module: the
parent portal shows them, per child, what is aimed at everyone, at students or at parents,
limited to that child's classes. A parent without a linked child sees nothing.

A database created before 2026-12-24 needs `2026-12-24_allow_parent_audience.sql`; without it
the value answers 400.

---

## Data model

Table `announcements`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `title` | text | NOT NULL |
| `content` | text | NOT NULL |
| `target_role` | text | nullable, CHECK `admin` \| `teacher` \| `student` \| `parent` |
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

- **Deleting the target class widens the notice.** `class_id` is `SET NULL`, so a
  class-specific announcement silently becomes school-wide rather than disappearing.
- **Only admins publish.** A teacher cannot announce to their own class; they would use a
  [discussion thread](discussions.module.md) instead.
