# Parents Module

Parent profiles, the parent↔student link, and the read-only parent portal that exposes a
linked child's academic record.

The portal is the largest single group of endpoints in the backend (nine readers), and all
nine are gated by one relationship check.

---

## Endpoints

### Administration — admin only

| Method | Path | Handler |
| --- | --- | --- |
| GET | `/api/parents` | `getAllParents` |
| POST | `/api/parents` | `create` |
| GET | `/api/parents/:parentId/students` | `getLinkedStudents` |
| POST | `/api/parents/:parentId/students/:studentId` | `linkStudent` |
| DELETE | `/api/parents/:parentId/students/:studentId` | `unlinkStudent` |

### Parent portal — parent, admin

| Method | Path | Reads from |
| --- | --- | --- |
| GET | `/api/parents/students` | the caller's own linked children |
| GET | `/api/parents/students/:studentId/attendance` | [Attendance](attendance.module.md) |
| GET | `/api/parents/students/:studentId/grades` | [Grades](grades.module.md) |
| GET | `/api/parents/students/:studentId/report-cards` | [Report Cards](report-cards.module.md) |
| GET | `/api/parents/students/:studentId/assignments` | [Assignments](assignments.module.md) |
| GET | `/api/parents/students/:studentId/materials` | [Materials](materials.module.md) |
| GET | `/api/parents/students/:studentId/timetable` | [Timetable](timetable.module.md) |
| GET | `/api/parents/students/:studentId/quizzes` | [Quizzes](quizzes.module.md) |
| GET | `/api/parents/students/:studentId/announcements` | [Announcements](announcements.module.md) |
| GET | `/api/parents/students/:studentId/calendar-events` | [Calendar Events](calendar-events.module.md) |

---

### What the portal leaves out

- `/report-cards` returns **published** cards only. See [Report Cards](report-cards.module.md).
- `/quizzes` returns questions **without** `correct_option` and `expected_answer`. See
  [Quizzes](quizzes.module.md).

---

## Linking is a path-parameter operation

```
POST /api/parents/{parentId}/students/{studentId}
Body: { "relationship_type": "guardian" }
```

**Both ids are path parameters.** `studentId` is *not* read from the body — a request to
`POST /api/parents/{parentId}/students` with `{ student_id }` matches no route and returns
404.

| Field | Location | Required |
| --- | --- | --- |
| `parentId` | path | yes, UUID |
| `studentId` | path | yes, UUID |
| `relationship_type` | body | no, defaults to `'parent'`, max 50 chars |

Unlinking uses the same two path parameters with `DELETE`. Because `student_parents` has a
composite primary key and **no surrogate `id`**, removal goes through
`studentParentModel.removeByCompositeKey(parentId, studentId)` rather than a delete-by-id.

---

## Access control

Every portal endpoint performs the same two steps before reading anything:

```js
const parent = await accessService.getParentProfile(req.appUser);   // 404 if no parents row
await accessService.ensureParentHasStudentAccess(parent.id, studentId);  // 403 if not linked
```

`ensureParentHasStudentAccess` loads the parent's linked students from `student_parents` and
throws **403** unless `studentId` is among them.

| Caller | Portal access |
| --- | --- |
| parent | only children linked to them |
| admin | allowed by the role gate, but still resolved through `getParentProfile` — an admin **without** a `parents` row gets 404 |
| teacher, student | 403 at the role gate |

**Consequence: a parent with no links is inert.** Every portal route 403s. When the whole
parent role appears broken, check `student_parents` first — the link is created only by the
admin endpoint above.

---

### `GET /api/parents/students`

Returns the caller's own linked children. Each row is a **student augmented with the
relationship**, because `studentParentModel.getStudentsByParentId` selects
`relationship_type, students(*, users(full_name))` and flattens the embed:

```json
{
  "success": true,
  "data": [
    {
      "id": "22222222-2222-4222-8222-222222222222",
      "user_id": "33333333-3333-4333-8333-333333333333",
      "student_code": "STU-1001",
      "date_of_birth": "2012-05-20",
      "users": { "full_name": "Maria Garcia" },
      "relationship_type": "guardian"
    }
  ]
}
```

`GET /api/parents/:parentId/students` returns the same shape for an arbitrary parent, for
admins.

---

## Data model

### `parents`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | **UNIQUE**, NOT NULL → `users(id)` CASCADE |
| `phone`, `address` | text | |

### `student_parents`

| Column | Type | Constraints |
| --- | --- | --- |
| `student_id` | uuid | NOT NULL → `students(id)` CASCADE |
| `parent_id` | uuid | NOT NULL → `parents(id)` CASCADE |
| `relationship_type` | text | default `'parent'` |
| `created_at` | timestamptz | NOT NULL default `now()` |

**Primary key:** `(student_id, parent_id)` — no surrogate id, and a pair can exist only
once. The relationship is many-to-many: a child may have several guardians and a guardian
several children.

---

## Where else the link is used

`student_parents` is read well outside this module:

| Consumer | Uses it for |
| --- | --- |
| [Billing](billing.module.md) | `getBillingScopeUserIds` — a parent sees their children's invoices |
| [Students](students.module.md) | `ensureAppUserCanAccessStudent` for the parent branch |
| [Leave Requests](leave-requests.module.md) | filing and reading leave for a child |

So an incorrect link does not merely affect the portal — it changes what financial records a
parent can see.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | `parentId` or `studentId` is not a valid UUID |
| 403 | Parent requesting a child they are not linked to |
| 404 | Caller has no `parents` row ("Parent profile not found"), or the parent id does not exist |
| 409 | The link already exists (composite PK violation) |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/parents/parent.routes.js` | Routes; `/:parentId/students` before the literal `/students` group |
| `src/modules/parents/parent.controller.js` | Admin management plus the nine portal readers |
| `src/modules/parents/studentParent.model.js` | `getStudentsByParentId`, `removeByCompositeKey` |
| `src/shared/access/access.service.js` | `getParentProfile`, `ensureParentHasStudentAccess` |
| `src/modules/parents/parent.validators.js` | `parentCreateRules`, `studentParentLinkRules` |
| `src/shared/validation/rules.js` | `studentTranscriptRules` |

---

## Gotchas

- **`POST /api/parents` does not create a login.** A `users` row with role `parent` must
  exist first — see [Users](users.module.md).
- **`/api/parents/students` and `/api/parents/:parentId/students` are different endpoints**
  with different meanings: "my children" versus "that parent's children". They do not
  collide because one has one path segment after `/parents` and the other has two.
- **Portal readers apply `filterRows`**, so they accept the same query filters as the
  underlying resource — but that filtering happens in memory, after the rows are fetched.
- **Parents cannot reach announcements or calendar events directly.** `target_role` has no
  `parent` value; the portal endpoints are how a parent sees them, scoped to a child.
- Deleting either side of a link removes the `student_parents` row by cascade, silently
  revoking the parent's access to that child's data.
