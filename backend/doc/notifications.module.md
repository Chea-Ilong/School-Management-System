# Notifications Module

A per-user feed written by the backend when something happens elsewhere. Users read and
dismiss their own; only admins create them directly.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/notifications` | admin, parent, student, teacher | `list` — forced to own rows |
| POST | `/api/notifications` | **admin** | `create` |
| PUT | `/api/notifications/read-all` | admin, parent, student, teacher | `readAll` |
| GET | `/api/notifications/:id` | recipient or admin | `getById` |
| PUT | `/api/notifications/:id` | recipient or admin | `update` |
| DELETE | `/api/notifications/:id` | recipient or admin | `remove` |

`/read-all` is registered **before** `/:id`, or the literal would be parsed as an id.

---

## Where notifications come from

Most rows are written by `notificationService`, invoked as fire-and-forget side effects from
other modules. A dispatch failure is logged and **never** fails the originating request:

| Trigger | Service method | Type |
| --- | --- | --- |
| Grade posted | `notifyGradePosted` | `academic` |
| Marked absent | `notifyAttendanceAbsent` | `attendance` |
| Announcement created | `notifyAnnouncementCreated` | `system` |
| Assignment created | `notifyAssignmentCreated` | `academic` |
| Leave requested | `notifyLeaveRequested` | `system` |
| Message sent | `notifyMessageSent` | `system` |
| Report card published | `notifyReportCardCreated` | `academic` |

An announcement notifies the people who can read it. Without a class that is everyone, or
everyone with its target role. With a class it is that class's students, their parents and its
teachers, narrowed to the target role if there is one.

Each role gets a link to its own page, for example `/student/my-grades` and `/parent/grades`
for the same grade.

`POST /api/notifications` exists for admin-authored announcements outside those triggers.

---

### `GET /api/notifications`

| Query param | Notes |
| --- | --- |
| `user_id` | admin only in practice — non-admins are already forced to their own id |
| `is_read` | `'true'` or `'false'` as strings |
| `page`, `limit`, `sortBy`, `sortOrder`, `cursor` | `sortBy` accepts only `created_at` |

**Response:**

```json
{
  "success": true,
  "data": {
    "data": [ { "id": "…", "title": "New Grade Posted", "type": "academic", "is_read": false } ],
    "count": 37,
    "page": 1,
    "limit": 20,
    "nextCursor": "2026-07-01T09:00:00.000Z"
  }
}
```

Like billing, this endpoint uses the `{ data, count, page, limit, nextCursor }` envelope
rather than `{ rows, meta }`.

---

### `PUT /api/notifications/:id`

```json
{ "is_read": true }
```

For a **recipient** the payload is narrowed server-side to `{ is_read }` — the title,
message, link and `user_id` cannot be rewritten. An **admin** may edit any field.

---

## Access control

`list` forces `user_id = req.appUser.id` for every non-admin *before* applying client
filters, so a crafted `?user_id=` cannot escape it.

Single-row routes call `accessService.ensureOwnsNotification`, which throws **403** unless
the caller owns the row. Admins bypass.

---

## Data model

Table `notifications`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | NOT NULL → `users(id)` CASCADE |
| `title` | text | NOT NULL |
| `message` | text | NOT NULL |
| `type` | text | NOT NULL, CHECK `system` \| `message` \| `billing` \| `academic` \| `attendance` \| `leave` |
| `is_read` | boolean | NOT NULL default `false` |
| `link` | text | nullable |
| `created_at` | timestamptz | NOT NULL default `now()` |

**There is no `read_at` column.** Read state is the boolean alone.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Invalid `type` on create |
| 403 | Reading, updating or deleting another user's notification |
| 404 | Notification id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/notifications/notification.routes.js` | Routes; `/read-all` before `/:id` |
| `src/modules/notifications/notification.controller.js` | Scoped list, ownership checks, field narrowing, `readAll` |
| `src/modules/notifications/notification.service.js` | Recipient resolution and dispatch |
| `src/shared/access/access.service.js` | `ensureOwnsNotification` |

---

## Gotchas

- **`link` is a frontend route path.** It must match a route the recipient's role can reach,
  or the notification only opens their dashboard.
- **The list is paginated.** Computing an unread count from a single page caps it at the page
  size.
- `/api/notifications` is on the response-cache allowlist, so a freshly created notification
  may not appear for up to `RESPONSE_CACHE_TTL_MS`.
