# Discussions Module

Threaded discussion attached to a class-subject, with a lock control for moderation. The
only module where a **student may create content** that other students see.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/discussions` | admin, teacher, student | `list` |
| POST | `/api/discussions` | admin, teacher, **student** | `createThread` |
| GET | `/api/discussions/:id` | admin, teacher, student | `getById` |
| POST | `/api/discussions/:id/messages` | admin, teacher, **student** | `createMessage` |
| PUT | `/api/discussions/:id/lock` | admin, **teacher** | `updateLock` |

Students may start threads and reply; only staff may lock. There is no edit or delete route
for a thread or an individual message.

---

### `POST /api/discussions`

```json
{
  "class_subject_id": "66666666-6666-4666-8666-666666666666",
  "title": "Question about the homework",
  "body": "Should question 3 use the second formula?"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `class_subject_id` | yes | UUID; caller must have access to it |
| `title` | yes | non-empty |
| `body` | no | string |

Access is checked with `accessService.ensureAppUserCanAccessClassSubject`, which dispatches
by role — teacher assignment for a teacher, enrolment for a student.

`created_by_user_id` and `created_by_role` are stamped from `req.appUser`, so authorship
cannot be forged.

---

### `POST /api/discussions/:id/messages`

```json
{ "message": "Yes — use the second formula." }
```

`message` is required and non-empty.

---

### `PUT /api/discussions/:id/lock`

```json
{ "locked": true }
```

When a thread is locked:

| Caller | Posting a message |
| --- | --- |
| student | **403** |
| teacher | allowed |
| admin | allowed |

Staff can still post to a locked thread, so a teacher can add a closing note after locking.

---

## Access control

| Caller | Sees threads for |
| --- | --- |
| admin | every class-subject |
| teacher | class-subjects they are assigned to |
| student | class-subjects of classes they are enrolled in |
| parent | **no access at all** |

Parents are excluded from discussions entirely — there is no portal endpoint for them, and
`created_by_role` has no `parent` value.

---

## Data model

### `discussion_threads`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `class_subject_id` | uuid | NOT NULL → `class_subjects(id)` CASCADE |
| `title` | text | NOT NULL |
| `body` | text | nullable |
| `created_by_user_id` | uuid | NOT NULL → `users(id)` CASCADE |
| `created_by_role` | text | NOT NULL, CHECK `admin` \| `teacher` \| `student` |
| `locked` | boolean | NOT NULL default `false` |

### `discussion_messages`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `thread_id` | uuid | NOT NULL → `discussion_threads(id)` CASCADE |
| `message` | text | NOT NULL |
| `created_by_user_id` | uuid | NOT NULL → `users(id)` CASCADE |
| `created_by_role` | text | NOT NULL, CHECK `admin` \| `teacher` \| `student` |

Note `created_by_role` **excludes `parent`** on both tables — the schema itself encodes that
parents cannot participate.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Missing `title` or `message` |
| 403 | Class-subject outside the caller's scope; student posting to a locked thread; a parent calling any route |
| 404 | Thread id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/discussions/discussion.routes.js` | Routes |
| `src/modules/discussions/discussion.controller.js` | Scoped list, thread and message creation, lock |
| `src/modules/discussions/discussionThread.model.js` | `getByClassSubjectIds` |
| `src/modules/discussions/discussionMessage.model.js` | `getByThreadId` |
| `src/modules/discussions/discussion.validators.js` | `discussionThreadCreateRules`, `discussionMessageCreateRules`, `discussionThreadLockRules` |

---

## Gotchas

- **The list returns threads only**, without messages. Messages are fetched per thread via
  `GET /api/discussions/:id`.
- **Nothing can be edited or deleted.** A mistaken message is permanent short of direct
  database access.
- **Deleting the class-subject cascades away every thread and message** beneath it.
- **A locked thread is still readable** — locking only prevents student posting.
