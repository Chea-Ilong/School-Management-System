# Submissions Module

A student's response to an assignment: free text, a URL, uploaded files, or a combination.
Exactly one row per (assignment, student), which makes the create endpoint an upsert.

---

## Endpoints

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/submissions` | admin, teacher, student | `list` |
| POST | `/api/submissions` | **student** | `save` |
| GET | `/api/submissions/:id` | admin, teacher, student | `getById` |

There is **no update or delete route**. Re-posting replaces the existing submission.

---

### `POST /api/submissions` — an upsert

Accepts `multipart/form-data` (up to five files under the repeated field name `files`) or
plain JSON. The middleware chain is:

```
requireAuth → requireRole('student') → uploadFiles (multer) → submissionSaveRules → save → handleUploadError
```

**Request (JSON):**

```json
{
  "assignment_id": "55555555-5555-4555-8555-555555555555",
  "submission_text": "My completed chapter summary."
}
```

**Request (multipart):** the same text fields, plus one or more `files` parts.

| Field | Required | Rule |
| --- | --- | --- |
| `assignment_id` | yes | valid UUID |
| `submission_text` | no | string, max 5000 |
| `submission_url` | no | string, max 1000 |
| `files` | no | up to 5 binary parts, each ≤ `MAX_UPLOAD_BYTES` |

**At least one of `submission_text`, `submission_url` or an uploaded file is required** —
an otherwise-empty submission returns 400 with
`"submission_text, submission_url, or at least one uploaded file is required"`.

The handler is called `save` because of the unique constraint: if a row already exists for
this (assignment, student) it is **updated**; otherwise it is created. A student can
therefore resubmit without hitting a 409.

`student_id` is resolved from the authenticated user, never from the body.

---

## Access control

| Caller | Sees | May write |
| --- | --- | --- |
| admin | every submission | ✗ |
| teacher | submissions for assignments under their class-subjects | ✗ |
| student | only their own submissions | own, and only for an assignment in a class they are enrolled in |

A student submitting for an assignment outside their enrolment is rejected before the write.

---

## File handling

Uploads are delegated to `storageService`:

```
multer (memory) → storageService.uploadFiles('submission', submissionId, files, userId)
                → Supabase Storage bucket  STORAGE_SUBMISSIONS_BUCKET
                → uploaded_files row  { entity_type: 'submission', entity_id, storage_path, … }
```

Read paths call `attachFiles`, which returns each submission with its attachments under the
key **`files`**:

```json
{
  "id": "63636363-…",
  "assignment_id": "55555555-…",
  "student_id": "22222222-…",
  "submission_text": "My completed chapter summary.",
  "status": "submitted",
  "submitted_at": "2026-04-09T09:30:00.000Z",
  "files": [
    {
      "id": "64646464-…",
      "original_name": "chapter-summary.pdf",
      "storage_path": "submission/63636363/1712-abc-chapter-summary.pdf",
      "mime_type": "application/pdf",
      "file_size": 245760,
      "signed_url": "https://…/object/sign/…?token=…"
    }
  ]
}
```

The key is **`files`**, not `uploaded_files`. Download via `signed_url`, which is generated
per response and expires after **one hour**; `storage_path` is an internal bucket key and is
not directly fetchable.

---

## Data model

Table `submissions`:

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `assignment_id` | uuid | NOT NULL → `assignments(id)` CASCADE |
| `student_id` | uuid | NOT NULL → `students(id)` CASCADE |
| `submission_text` | text | nullable |
| `submission_url` | text | nullable |
| `status` | text | NOT NULL default `submitted`, CHECK `submitted` \| `returned` |
| `submitted_at` | timestamptz | NOT NULL default `now()` |

**Unique:** `(assignment_id, student_id)`.

Attachments live in `uploaded_files` with `entity_type = 'submission'` and
`entity_id = submissions.id`. That table has **no foreign key** to `submissions` — the link
is by convention — so deleting a submission leaves its `uploaded_files` rows behind unless
the controller cleans them up.

---

## Status vs. grading

`status` is only ever `submitted` or `returned`. **It carries no grade.** Marking lives in
[Grades](grades.module.md) as a separate row keyed by the same (assignment, student) pair.
A submission can be graded while still `submitted`.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Missing `assignment_id`; empty submission; file over `MAX_UPLOAD_BYTES`; more than 5 files |
| 403 | Non-student attempting to submit; assignment outside the student's enrolment |
| 404 | Submission or assignment id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/submissions/submission.routes.js` | Routes, multer, upload error handler |
| `src/modules/submissions/submission.controller.js` | `save` upsert, `attachFiles`, role-branching list |
| `src/modules/submissions/submission.model.js` | `getByAssignmentIds`, `getByStudentId`, `getByAssignmentAndStudent` |
| `src/shared/storage/storage.service.js` | Upload, signed URLs, listing by entity |
| `src/shared/middlewares/upload.middleware.js` | Memory storage, size and count limits |

---

## Gotchas

- **The response key is `files`.**
- **Signed URLs expire after an hour** and are regenerated on each read — do not persist
  them.
- **The row is written before the upload completes**, so a storage failure can leave a
  submission with no attachments rather than failing the request.
- **`uploaded_files` has no FK to submissions**, so orphaned file rows are possible.
- Deleting the assignment cascades the submission away, taking the student's work with it.
