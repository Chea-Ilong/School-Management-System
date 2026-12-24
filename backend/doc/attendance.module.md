# Attendance Module

Daily per-student attendance for a class. Exactly one record per (student, class, date).

Attendance is written by teachers during the school day, read by admins, teachers, students
and parents through four different endpoints, and consumed by both the report-card generator
and the analytics dashboard. It is also the one table another module writes into directly:
approving a leave request stamps `excused` rows on the student's behalf.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/attendance` | admin, teacher | `attendanceController.list` |
| POST | `/api/attendance` | teacher | `attendanceController.create` |
| PUT | `/api/attendance/:id` | teacher, admin | `attendanceController.update` |

Attendance for **one** student is read elsewhere:

| Method | Path | Roles | Module |
| --- | --- | --- | --- |
| GET | `/api/students/:id/attendance` | admin, teacher, student | [Students](students.module.md) |
| GET | `/api/parents/students/:studentId/attendance` | parent, admin | [Parents](parents.module.md) |

There is deliberately **no DELETE**. A mistake is corrected by updating `status`, which
preserves the fact that the register was taken.

---

### `GET /api/attendance`

Lists attendance records. Accepts any column as an equality filter via the query string,
plus `page` / `limit` for pagination.

| Query param | Type | Notes |
| --- | --- | --- |
| `student_id` | uuid | Filter to one student |
| `class_id` | uuid | Filter to one class |
| `date` | `YYYY-MM-DD` | Filter to one day |
| `status` | enum | `present` \| `absent` \| `late` \| `excused` |
| `page`, `limit` | integer | Both required to paginate; `limit` capped at 100 |

**Response (unpaginated — a bare array):**

```json
{
  "success": true,
  "data": [
    {
      "id": "58585858-5858-4858-8858-585858585858",
      "student_id": "22222222-2222-4222-8222-222222222222",
      "class_id": "44444444-4444-4444-8444-444444444444",
      "date": "2026-03-31",
      "status": "present",
      "marked_by": "56565656-5656-4656-8656-565656565656",
      "created_at": "2026-03-31T08:05:00.000Z"
    }
  ]
}
```

**Response (with `?page=1&limit=20`):**

```json
{
  "success": true,
  "data": {
    "rows": ["…as above…"],
    "meta": { "page": 1, "limit": 20, "total": 812, "totalPages": 41 }
  }
}
```

Note the shape change. A client that always reads `data.length` breaks the moment it starts
paginating.

---

### `POST /api/attendance`

Marks one student for one class on one date. Teacher-only.

**Request:**

```json
{
  "student_id": "22222222-2222-4222-8222-222222222222",
  "class_id": "44444444-4444-4444-8444-444444444444",
  "date": "2026-03-31",
  "status": "present"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `student_id` | yes | valid UUID |
| `class_id` | yes | valid UUID |
| `date` | yes | ISO-8601 date |
| `status` | yes | **`present` \| `absent` \| `late`** — see the note below |
| `marked_by` | no | accepted but **overwritten** by the server |

**Response — 201:**

```json
{
  "success": true,
  "message": "Attendance created successfully",
  "data": { "id": "…", "status": "present" }
}
```

`marked_by` is always stamped from the authenticated teacher's profile. Supplying it in the
body has no effect — attribution cannot be forged.

---

### `PUT /api/attendance/:id`

Corrects an existing record. Teachers may amend their own classes; admins may amend any.
All fields are optional; `attendanceUpdateRules` applies the same per-field rules as create.

---

## Access control

Three layers apply, as everywhere ([Platform](platform.module.md)). The row-level layer is
what actually constrains a teacher:

| Caller | `GET /api/attendance` | `POST` / `PUT` |
| --- | --- | --- |
| admin | every record | any record |
| teacher | records **they marked themselves**, in classes they teach | only their assigned classes, and the student must be enrolled in that class |
| student | *(no access to this route)* | — |
| parent | *(no access to this route)* | — |

The teacher scope is resolved as:

```
req.appUser → accessService.getTeacherProfile()  → teachers.id
            → getTeacherClassIds(teacherId)      → class_subjects → class_id[]
            → attendance rows for those class IDs where marked_by = teachers.id
```

Creation additionally calls `accessService.ensureStudentBelongsToClass`, which returns
**400** (not 403) when the student is not enrolled — that is a data error, not a permission
error.

---

## Data model

Table `attendance`:

| Column | Type | Constraints | Notes |
| --- | --- | --- | --- |
| `id` | uuid | PK, default `gen_random_uuid()` | |
| `student_id` | uuid | NOT NULL → `students(id)` ON DELETE CASCADE | |
| `class_id` | uuid | NOT NULL → `classes(id)` ON DELETE CASCADE | |
| `date` | date | NOT NULL | Plain date, **no timezone** |
| `status` | text | NOT NULL, CHECK | `present` \| `absent` \| `late` \| `excused` |
| `marked_by` | uuid | → `teachers(id)` ON DELETE SET NULL | Null for leave-generated rows |
| `created_at` | timestamptz | NOT NULL, default `now()` | |

**Unique:** `(student_id, class_id, date)` — one register entry per student per class per
day.

---

## The validator is narrower than the database

This is the single most surprising thing about this module:

| Value | Database CHECK | API validator | Written by |
| --- | --- | --- | --- |
| `present` | ✅ | ✅ | teacher |
| `absent` | ✅ | ✅ | teacher |
| `late` | ✅ | ✅ | teacher |
| `excused` | ✅ | ❌ **rejected** | leave approval only |

`attendanceCreateRules` allows only `present`, `absent` and `late`. `excused` exists at the
database level but **cannot be set through the API**. It is written exclusively by
`patchExcusedAttendance` in [Leave Requests](leave-requests.module.md), which sets:

```js
{ status: 'excused', marked_by: null }
```

`marked_by = null` is therefore a reliable marker that a row was produced by leave approval
rather than by a teacher taking the register.

---

## Downstream consumers

| Consumer | Uses attendance for |
| --- | --- |
| [Report Cards](report-cards.module.md) | `attendance_rate` on the generated card |
| [Analytics](analytics.module.md) | `attendance-trends` and `attendance-summary` |
| [Notifications](notifications.module.md) | `notifyAttendanceAbsent` on an absent mark |
| [Parents](parents.module.md) | the child attendance view |

Marking a student absent dispatches `notificationService.notifyAttendanceAbsent`. It is
fire-and-forget: a notification failure is logged and never fails the attendance write.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure, or the student is not enrolled in the class |
| 401 | Missing or invalid bearer token |
| 403 | Caller is not a teacher, or the class is not one they teach |
| 404 | `PUT` against an id that does not exist (`PGRST116`) |
| 409 | A record already exists for that (student, class, date) — use `PUT` |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/attendance/attendance.routes.js` | Route definitions and role gates |
| `src/modules/attendance/attendance.controller.js` | Role-branching list, `marked_by` stamping, `getByStudentId` |
| `src/modules/attendance/attendance.model.js` | `getByStudentId`, class-scoped queries |
| `src/modules/attendance/attendance.validators.js` | `attendanceCreateRules`, `attendanceUpdateRules` |
| `src/shared/access/access.service.js` | `getTeacherClassIds`, `ensureStudentBelongsToClass` |

---

## Gotchas

- **`date` is a plain SQL `date`.** Send `YYYY-MM-DD`. Sending a full ISO timestamp risks
  the value landing on the adjacent day once the timezone is applied.
- **Re-marking returns 409, not an update.** The unique constraint rejects a second insert
  for the same (student, class, date). Clients that retry a failed request must use `PUT`.
- **A teacher does not see the whole register.** Rows marked by a co-teacher, and `excused`
  rows (which have no `marked_by`), are left out of their list, yet marking the same student
  and day again still answers 409.
- **`excused` rows are invisible to a register UI** that only offers the three
  teacher-settable statuses; the row exists and counts toward the attendance rate.
- **Volume.** Attendance is the largest table in the system: `students × classes × days`.
  In the populator (`npm run populate`) it dominates every profile, which makes it the right
  table to test pagination against.
- Deleting a class or student cascades their attendance away permanently; there is no soft
  delete.
