# Subjects Module

The catalogue of subjects that can be taught. A subject on its own carries no scheduling or
staffing — it becomes teachable only when joined to a class in
[Class Subjects](class-subjects.module.md).

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/subjects` | admin, teacher, student | `list` |
| POST | `/api/subjects` | **admin** | `create` |
| GET | `/api/subjects/:id` | admin, teacher, student | `getById` |
| PUT | `/api/subjects/:id` | **admin** | `update` |
| DELETE | `/api/subjects/:id` | **admin** | `remove` |

The catalogue is **unscoped** — every authenticated role sees every subject. It contains no
personal data, so there is nothing to scope.

`/api/subjects` is on the response-cache allowlist, which suits a near-static lookup table.

---

### `POST /api/subjects`

```json
{ "subject_name": "Combined Science", "subject_code": "SCI-8" }
```

| Field | Required | Rule |
| --- | --- | --- |
| `subject_name` | yes | non-empty |
| `subject_code` | yes | non-empty, **unique across the catalogue** |

---

## Data model

Table `subjects`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `subject_name` | text | NOT NULL |
| `subject_code` | text | **UNIQUE**, NOT NULL |
| `created_at` | timestamptz | NOT NULL default `now()` |

`subject_name` is **not** unique — only the code is. Two entries may share a display name
with different codes (for example a subject taught at two levels).

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure — missing name or code |
| 403 | Non-admin attempting a write |
| 404 | Subject id does not exist |
| 409 | `subject_code` already in use (`23505`) |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/subjects/subject.routes.js` | Routes |
| `src/modules/subjects/subject.controller.js` | Generic CRUD |
| `src/modules/subjects/subject.model.js` | `subjectModel` |
| `src/modules/subjects/subject.validators.js` | `subjectCreateRules`, `subjectUpdateRules` |

---

## Gotchas

- **Deleting a subject is the widest cascade in the schema.** It removes every
  `class_subjects` row referencing it, and from there every assignment, submission, grade,
  material, quiz, quiz attempt, timetable entry and discussion thread beneath those joins —
  across *all* classes that taught it. There is no confirmation step and no soft delete.
- Renaming a subject is safe: nothing denormalises the name.
