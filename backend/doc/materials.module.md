# Materials Module

Teacher-published learning resources for a class-subject: a title and description plus an
optional link and/or uploaded files.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/materials` | admin, teacher, student | `list` |
| POST | `/api/materials` | **teacher** | `create` |
| GET | `/api/materials/:id` | admin, teacher, student | `getById` |
| DELETE | `/api/materials/:id` | admin, teacher | `remove` |

**There is no update route.** A material is replaced by deleting and re-creating it, which
also avoids the question of what happens to attachments on edit.

---

### `POST /api/materials`

Accepts `multipart/form-data` (up to five files under the repeated field `files`) or plain
JSON.

```json
{
  "class_subject_id": "66666666-6666-4666-8666-666666666666",
  "title": "Chapter 1 Notes",
  "description": "Reading material for next class.",
  "resource_url": "https://example.com/materials/chapter-1"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `class_subject_id` | yes | UUID; must be one the teacher is assigned to |
| `title` | yes | non-empty |
| `description` | no | string |
| `resource_url` | no | string |
| `files` | no | up to 5 binary parts, each ≤ `MAX_UPLOAD_BYTES` |

Unlike a submission, a material with **no** link and no files is accepted — the title and
description alone are meaningful.

`created_by` is stamped from the authenticated teacher.

---

## Access control

| Caller | Sees | May write |
| --- | --- | --- |
| admin | every material | delete only |
| teacher | materials for their class-subjects | create and delete, own class-subjects only |
| student | materials for class-subjects of classes they are enrolled in | ✗ |
| parent | — | via `GET /api/parents/students/:studentId/materials` |

---

## File handling

Identical in shape to [Submissions](submissions.module.md), but against
`STORAGE_MATERIALS_BUCKET`:

- Uploads go through `storageService.uploadFiles('material', materialId, files, userId)`.
- Read paths attach the list under **`files`**, each entry carrying a one-hour `signed_url`.
- **Deleting a material also removes its stored objects** via
  `storageService.deleteFilesByEntity('material', id)` — unlike submissions, where no delete
  route exists.

The bucket is created lazily on first successful upload, which requires
`SUPABASE_SERVICE_ROLE_KEY` to be configured.

---

## Data model

Table `materials`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `class_subject_id` | uuid | NOT NULL → `class_subjects(id)` CASCADE |
| `title` | text | NOT NULL |
| `description` | text | nullable |
| `resource_url` | text | nullable |
| `created_by` | uuid | → `teachers(id)` SET NULL |
| `created_at` | timestamptz | NOT NULL default `now()` |

Attachments live in `uploaded_files` with `entity_type = 'material'`.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure; file too large; more than five files |
| 403 | Teacher publishing to a class-subject they are not assigned to |
| 404 | Material id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/materials/material.routes.js` | Routes, multer, upload error handler |
| `src/modules/materials/material.controller.js` | Role-branching list, `attachFiles`, delete-with-storage |
| `src/modules/materials/material.model.js` | `getByClassSubjectIds` |
| `src/shared/storage/storage.service.js` | Storage, signed URLs, `deleteFilesByEntity` |

---

## Gotchas

- **Use `signed_url` to download.** `storage_path` is an internal bucket key.
- **The material row is created before its files upload**, so a storage failure leaves a
  material with no attachments rather than failing the request.
- **`ensureBucket` memoises its in-flight promise.** One transient storage failure can
  poison uploads until the process restarts.
- Deleting the class-subject cascades the material away, but the `uploaded_files` rows have
  no FK and are only cleaned up when the material is deleted through the API.
