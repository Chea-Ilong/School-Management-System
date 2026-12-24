# Quizzes Module

Quiz authoring, student attempts, automatic scoring, manual review of written answers, and a
reusable question bank. Three route groups share one domain and one service
(`src/modules/quizzes/quiz.service.js`), which is where all the scoring logic lives.

This is the most logic-heavy module in the backend: it is the only one that computes a
score, the only one that must hide fields from a role, and the only one whose input is
partially untrusted arithmetic.

---

## Endpoints

### Quizzes — `/api/quizzes`

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/quizzes` | admin, teacher, student | `quizController.list` |
| POST | `/api/quizzes` | teacher | `quizController.create` |
| GET | `/api/quizzes/:id` | admin, teacher, student | `quizController.getById` |
| POST | `/api/quizzes/:id/attempts` | student | `quizAttemptController.submit` |

### Attempts — `/api/quiz-attempts`

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/quiz-attempts` | admin, teacher, student | `quizAttemptController.list` |
| GET | `/api/quiz-attempts/:id` | admin, teacher, student | `quizAttemptController.getById` |
| PUT | `/api/quiz-attempts/:id/review` | teacher | `quizAttemptController.review` |

### Question bank — `/api/quiz-bank`

| Method | Path | Roles |
| --- | --- | --- |
| GET | `/api/quiz-bank` | **teacher only** |
| POST | `/api/quiz-bank` | **teacher only** |

The bank is teacher-only in both directions — even an admin gets 403.

---

## Answer keys never reach students

`sanitizeQuizForStudent` enforces this, and every student-visible path must pass through it:

| Function | Strips | Applied to |
| --- | --- | --- |
| `sanitizeQuizForStudent(quiz)` | `correct_option`, `expected_answer` from every question | quiz list and detail, and the parent portal |
| `sanitizeQuizBankQuestion(row)` | `correct_option`, `expected_answer` | only the response to creating a bank question; the list returns them to their owner |

A teacher or admin sees the full question objects. A student sees the same objects with the
answer fields removed — not nulled, **removed**, so the key is absent from the JSON.

Any new quiz endpoint for students or parents that skips it leaks the answers.

---

### `POST /api/quizzes` — authoring

**Request:**

```json
{
  "class_subject_id": "66666666-6666-4666-8666-666666666666",
  "title": "Unit 3 Quiz",
  "description": "Covers photosynthesis.",
  "available_from": "2026-04-01T08:00:00.000Z",
  "due_date": "2026-04-14T23:59:59.000Z",
  "time_limit_minutes": 30,
  "attempt_limit": 2,
  "questions": [
    {
      "prompt": "What gas is released?",
      "question_type": "multiple_choice",
      "options": ["Oxygen", "Nitrogen", "Argon"],
      "correct_option": 0,
      "points": 5
    },
    {
      "prompt": "Explain the role of chlorophyll.",
      "question_type": "essay",
      "expected_answer": "Absorbs light energy.",
      "points": 10
    }
  ]
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `class_subject_id` | yes | UUID; must be one the teacher is assigned to |
| `title` | yes | non-empty |
| `description` | no | at most 1000 characters |
| `questions` | yes | at least one; validated per question (below) |
| `attempt_limit` | no | integer 1–20, default 1 |
| `time_limit_minutes` | no | integer 1–600 |
| `available_from`, `due_date` | no | ISO-8601 date-times |

**Per-question validation** (`validateQuizQuestions`):

- `question_type` must be `multiple_choice` or `essay`
- `prompt` must be non-empty
- `points` must be > 0 and ≤ 100
- multiple-choice: at least **two non-empty options**, and `correct_option` must index one
  of them

`created_by` is stamped from the authenticated teacher.

**Questions are denormalised into the quiz** as a jsonb array. Each question is assigned its
own generated `id` at authoring time, and that id is what attempts and reviews refer to.
Editing a bank question afterwards does **not** change quizzes already built from it.

---

### `POST /api/quizzes/:id/attempts` — submission

**Request:**

```json
{
  "answers": [
    { "question_id": "q-uuid-1", "selected_option": 0 },
    { "question_id": "q-uuid-2", "response_text": "Chlorophyll absorbs light." }
  ]
}
```

Only `question_id`, `selected_option` and `response_text` are read. **Any `auto_score`,
`manual_score` or `review_comment` in the payload is discarded** — see below.

**Gating**, in the order the handler checks it:

| Check | Failure |
| --- | --- |
| Student is enrolled in the class of the quiz's class-subject | **400** |
| Quiz is within its `available_from` / `due_date` window | **403** "closed" |
| Existing attempts < `attempt_limit` | **403** "attempt limit" |

**Response — 201:** the persisted attempt, including computed `auto_score`, `manual_score`,
`score`, `max_score` and `status`.

`attempt_number` is `previousAttempts.length + 1`, computed server-side.

---

### `PUT /api/quiz-attempts/:id/review` — manual grading

**Request:**

```json
{
  "reviews": [
    { "question_id": "q-uuid-2", "manual_score": 8, "review_comment": "Good explanation." }
  ],
  "feedback": "Solid work overall."
}
```

Teacher-only, and the teacher must own the quiz's class-subject. `graded_by` and `graded_at`
are stamped server-side; status becomes `graded`.

---

## Scoring

### At submission — `scoreQuizAttempt(questions, answers)`

For each question in the **quiz** (not the submission — a missing answer still counts
toward `max_score`):

| Question type | Behaviour |
| --- | --- |
| `multiple_choice` | `selected_option === correct_option` awards `points`, else 0 |
| `essay` | never auto-scored; its presence sets `status = 'needs_grading'` |

Returns `{ answers, autoScore, manualScore: 0, totalScore, maxScore, status }` where status
is `graded` when the quiz is entirely multiple-choice, otherwise `needs_grading`.

**Scoring fields are never read from input.** `normalizeSubmittedAnswer` initialises
`auto_score`, `manual_score` and `review_comment` server-side, and only `selected_option`
and `response_text` are copied from the submitted answer. Without that, a student could post
`auto_score: 500` and have it summed into the total at review time.

### At review — `applyManualReview(questions, answers, reviews)`

- `manual_score` per question must be between 0 and that question's `points`, else **400**
  with the offending question id.
- The **stored** `auto_score` is clamped to the question's `points` before being summed, so
  an attempt row poisoned before that fix cannot inflate a total.
- `score = auto_score + manual_score`; status becomes `graded`.

---

## Access control

| Caller | Quizzes | Attempts |
| --- | --- | --- |
| admin | all, unsanitised | all |
| teacher | quizzes for their class-subjects, unsanitised | attempts on their quizzes; may review |
| student | quizzes for classes they are enrolled in, **sanitised** | only their own attempts |
| parent | via `/api/parents/students/:studentId/quizzes`, **sanitised** | *(no access)* |

`getById` on an attempt explicitly rejects a student reading another student's attempt with
**403**.

---

## Data model

### `quizzes`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `class_subject_id` | uuid | NOT NULL → `class_subjects` CASCADE |
| `title` | text | NOT NULL |
| `description` | text | |
| `questions` | **jsonb** | NOT NULL |
| `available_from` | timestamptz | |
| `due_date` | timestamptz | |
| `time_limit_minutes` | integer | |
| `attempt_limit` | integer | NOT NULL default 1, CHECK between 1 and 20 |
| `created_by` | uuid | → `teachers` SET NULL |

### `quiz_attempts`

| Column | Type | Constraints |
| --- | --- | --- |
| `quiz_id`, `student_id` | uuid | NOT NULL, CASCADE |
| `attempt_number` | integer | NOT NULL default 1 |
| `answers` | jsonb | NOT NULL default `[]` |
| `status` | text | CHECK `submitted` \| `needs_grading` \| `graded` |
| `auto_score`, `manual_score`, `score`, `max_score` | numeric(7,2) | NOT NULL default 0 |
| `feedback`, `graded_by`, `graded_at` | | |

**Unique:** `(quiz_id, student_id, attempt_number)`.

### `quiz_bank_questions`

| Column | Type | Constraints |
| --- | --- | --- |
| `teacher_id` | uuid | NOT NULL → `teachers` CASCADE |
| `class_subject_id` | uuid | → `class_subjects` SET NULL (nullable) |
| `prompt` | text | NOT NULL |
| `question_type` | text | CHECK `multiple_choice` \| `essay` |
| `options` | jsonb | NOT NULL default `[]` |
| `correct_option` | integer | |
| `expected_answer` | text | |
| `default_points` | numeric(7,2) | NOT NULL default 1 |

**CHECK:** a `multiple_choice` row must have `jsonb_array_length(options) >= 2` **and** a
non-null `correct_option`. An `essay` row is unconstrained.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Question validation failed; student not enrolled; `manual_score` out of range |
| 403 | Not a teacher/student as required; quiz closed; attempt limit reached; another student's attempt |
| 404 | Quiz or attempt id does not exist |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/quizzes/quiz.service.js` | Normalisation, sanitising, `scoreQuizAttempt`, `applyManualReview` |
| `src/modules/quizzes/quiz.controller.js` | Authoring, role-scoped reads, sanitising |
| `src/modules/quizzes/quizAttempt.controller.js` | Submission gating, review |
| `src/modules/quizzes/quizBankQuestion.controller.js` | Bank list and create |
| `src/modules/quizzes/quiz.validators.js` | `quizCreateRules`, `quizSubmitRules`, `quizAttemptReviewRules`, `quizBankQuestionCreateRules` |

---

## Gotchas

- **`question_id` refers to the generated id inside the quiz's jsonb**, not to a
  `quiz_bank_questions` row. Answers and reviews that use the bank id will not match.
- **`max_score` is computed from the quiz, not the submission.** Skipping questions lowers
  the score, never the maximum.
- **A quiz with any essay question can never be fully auto-scored.** It stays
  `needs_grading` until a teacher reviews it, which is what report-card quiz averages wait
  on.
- **Editing a bank question does not propagate.** Quizzes hold their own copy.
- **`attempt_limit` defaults to 1.** Omitting it makes the quiz single-attempt.
- Both date bounds are optional. A quiz with neither is permanently open.
