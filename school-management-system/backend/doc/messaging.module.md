# Messaging Module

One-to-one direct messages between any two users, modelled as a **conversation with
participants** rather than as sender/receiver columns. That modelling choice is the source
of nearly every surprising behaviour in this module.

---

## Endpoints

All routes allow admin, parent, student and teacher.

| Method | Path | Handler | Notes |
| --- | --- | --- | --- |
| GET | `/api/direct-messages/contacts` | `contacts` | Addressable users |
| GET | `/api/direct-messages/thread/:userId` | `thread` | Conversation with one other user |
| GET | `/api/direct-messages` | `list` | All the caller's messages |
| POST | `/api/direct-messages` | `create` | Send; creates the conversation on first contact |
| GET | `/api/direct-messages/:id` | `getById` | Participants only |
| PUT | `/api/direct-messages/:id` | `update` | Participants only; read state only |
| DELETE | `/api/direct-messages/:id` | `remove` | Participants only |

`/api/direct-messages` uses the **messaging** rate limiter
(`RATE_LIMIT_MESSAGING_MAX`, default 600) — a higher ceiling than the API default, because
chat UIs poll.

---

## The conversation model

Three tables cooperate:

| Table | Role |
| --- | --- |
| `conversations` | the container; `type` is `direct` or `group` |
| `conversation_participants` | composite PK `(conversation_id, user_id)` — **the access-control table** |
| `direct_messages` | the messages; each has a `sender_id` and **no receiver column** |

`findOrCreateConversation(senderId, receiverId)`:

1. Load the sender's conversation IDs from `conversation_participants`.
2. Find which of those the receiver is also in.
3. Of the shared ones, take the first with `type = 'direct'`.
4. If none exists, insert a `conversations` row and **two** participant rows.

Because there is no receiver column, the API **derives** `receiver_id` on read: it is the
participant of the conversation who is not the message's sender. That happens in
`normalizeMessages`.

---

## Field-name mapping

The stored row and the API response are deliberately different shapes. This trips people up
constantly:

| Stored column | API field | Derivation |
| --- | --- | --- |
| `body` | `message_body` | renamed |
| `read_at` (timestamptz, nullable) | `is_read` (boolean) | `Boolean(read_at)` |
| — | `receiver_id` | the other participant in the conversation |
| — | `sender`, `receiver` | user objects looked up by id |

**On write** the field is `message_body`; **in the database** it is `body`. A client that
sends `body` will have it ignored.

---

### `POST /api/direct-messages`

```json
{
  "receiver_id": "99999999-9999-4999-8999-999999999999",
  "message_body": "Could we arrange a call this week?"
}
```

**Response — 201:**

```json
{
  "success": true,
  "message": "DirectMessage created successfully",
  "data": {
    "id": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    "conversation_id": "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    "sender_id": "11111111-1111-4111-8111-111111111111",
    "receiver_id": "99999999-9999-4999-8999-999999999999",
    "message_body": "Could we arrange a call this week?",
    "is_read": false,
    "created_at": "2026-07-26T09:00:00.000Z"
  }
}
```

`sender_id` is always the authenticated user; it is not read from the body.

---

### `GET /api/direct-messages/contacts`

Returns every user except the caller, selected as `id, full_name, role, email`, ordered by
`full_name`.

For a **non-admin**, if no admin appears in that list a second query fetches admins and
merges them in, de-duplicated by id. The intent is that a parent or student can always reach
the office.

---

### `GET /api/direct-messages/thread/:userId`

The messages shared with one other user. Resolves the caller's conversations, intersects
with conversations that `:userId` is also in, and returns messages from those — newest
first, paginated.

Returns an **empty page rather than 404** when no conversation exists yet, so a UI can open
a thread with someone before the first message is sent.

---

### `PUT /api/direct-messages/:id`

```json
{ "is_read": true }
```

**`is_read` is the only accepted field.** The handler builds its payload from scratch:

- `is_read: true` → `read_at = now()`
- `is_read: false` → `read_at = null`
- anything else in the body is ignored
- a body with no boolean `is_read` returns **400**

Message text, sender and conversation are immutable once delivered.

---

## Access control

Every single-message route calls `accessService.ensureIsConversationParticipant`, which
loads the message, then checks for a `conversation_participants` row matching
`(message.conversation_id, appUser.id)`. No row → **403**.

List and thread reads pre-filter to the caller's conversation IDs, so they never need the
per-row check.

**Admins are not privileged here.** An admin who is not a participant cannot read the
message, unlike in most other modules.

---

## Data model

### `conversations`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `type` | text | NOT NULL default `direct`, CHECK `direct` \| `group` |
| `title` | text | nullable |

### `conversation_participants`

| Column | Type | Constraints |
| --- | --- | --- |
| `conversation_id` | uuid | → `conversations` CASCADE |
| `user_id` | uuid | → `users` CASCADE |
| `joined_at` | timestamptz | NOT NULL default `now()` |

**Primary key:** `(conversation_id, user_id)` — no surrogate id.

### `direct_messages`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `conversation_id` | uuid | NOT NULL → `conversations` CASCADE |
| `sender_id` | uuid | NOT NULL → `users` CASCADE |
| `body` | text | NOT NULL |
| `read_at` | timestamptz | nullable |

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | `PUT` with no boolean `is_read` |
| 403 | Not a participant of the message's conversation |
| 404 | Message id does not exist |
| 429 | Messaging rate limit exceeded |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/messaging/directMessage.routes.js` | Routes; `/contacts` and `/thread/:userId` before `/:id` |
| `src/modules/messaging/directMessage.controller.js` | Thread and contact reads, sending, participant checks |
| `src/modules/messaging/messaging.service.js` | `findOrCreateConversation` |
| `src/shared/access/access.service.js` | `ensureIsConversationParticipant` |

---

## Gotchas

- **`message_body` on the wire, `body` in the database.** Also `is_read` (boolean) versus
  `read_at` (timestamp).
- **`receiver_id` is derived, not stored.** In a conversation that somehow has one
  participant it resolves to `null`.
- **The `type` column allows `group`**, but nothing in the API creates or handles group
  conversations; `findOrCreateConversation` only ever matches `direct`.
- **Contacts are unfiltered by role or relationship.** Every user can message every other
  user; there is no restriction preventing a student from messaging any parent.
- **Route order matters.** `/contacts` and `/thread/:userId` are literal-prefixed and must
  stay registered before `/:id`, or `contacts` would be parsed as a message id.
- Sending dispatches `notificationService.notifyMessageSent` (fire-and-forget).
