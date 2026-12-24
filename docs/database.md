# Database

Postgres, hosted by Supabase. [`backend/db/schema.sql`](../backend/db/schema.sql) is the full
definition; this page explains how the 35 tables fit together. The diagrams leave out most columns.

## People and classes

```mermaid
erDiagram
  users ||--o| students : "has profile"
  users ||--o| teachers : "has profile"
  users ||--o| parents : "has profile"
  students ||--o{ student_parents : ""
  parents ||--o{ student_parents : ""
  students ||--o{ enrollments : ""
  classes ||--o{ enrollments : ""
  classes ||--o{ class_subjects : ""
  subjects ||--o{ class_subjects : ""
  teachers ||--o{ class_subjects : teaches
  class_subjects ||--o{ timetable_entries : "weekly slots"

  users {
    uuid auth_user_id "login in Supabase Auth"
    text role "admin, teacher, student, parent"
  }
  class_subjects {
    uuid class_id
    uuid subject_id
    uuid teacher_id
  }
```

- **`users`** holds everyone. The password is not here but in Supabase Auth, linked by
  `auth_user_id`.
- **`class_subjects`** is the center of the schema: *this teacher teaches this subject in this
  class*. Coursework hangs off it, and it decides what a teacher can reach.
- **`student_parents`** decides which children a parent can see.

## Coursework and results

```mermaid
erDiagram
  class_subjects ||--o{ assignments : ""
  class_subjects ||--o{ materials : ""
  class_subjects ||--o{ quizzes : ""
  assignments ||--o{ submissions : "one per student"
  assignments ||--o{ grades : "one per student"
  quizzes ||--o{ quiz_attempts : ""
  students ||--o{ submissions : ""
  students ||--o{ grades : ""
  students ||--o{ quiz_attempts : ""
  students ||--o{ attendance : "one per class and day"
  students ||--o{ report_cards : "one per class and term"
  report_cards ||--o{ report_card_entries : "one per subject"
```

- A **grade** belongs to an assignment and a student, not to a submission, so work handed in on paper
  can be graded too.
- **Quiz questions** are stored inside the quiz. `quiz_bank_questions` is a separate collection to
  copy from.
- **`uploaded_files`** describes files of materials and submissions. Its `entity_id` has no foreign
  key, because it points to either table.

## Communication and operations

| Tables | Hold |
| --- | --- |
| `announcements`, `calendar_events` | Notices and dates. An empty `target_role` means everyone; an empty `class_id` means the whole school |
| `discussion_threads`, `discussion_messages` | Discussions of a class subject |
| `conversations`, `conversation_participants`, `direct_messages` | Messages between two people |
| `notifications` | One row per person and event |
| `invoices`, `payments` | An invoice belongs to a user; payments belong to an invoice |
| `leave_requests` | `user_id` asked, `student_id` will be absent |
| `assets`, `asset_assignments` | Equipment, and who had it when |
| `audit_logs` | Every change made through the API |

Two views, `analytics_monthly_revenue` and `analytics_enrollment_monthly`, serve the analytics page.

## Good to know

- **Deleting spreads.** Removing a user, class or subject also removes what depends on it. There is no
  trash.
- **The database checks values, not people.** It rejects an unknown status or a second grade for the
  same work, but [access control](architecture.md#access-control) is up to the API.
- **Dates and times are different types.** Attendance, leave requests and invoices use a plain date.
  Events, quizzes and the due dates of assignments are a time with a zone.

## Changing the database

### Set up a new one

Run `schema.sql`, then `migrations/2026-04-01_add_analytics_rollups.sql` for the two views. The other
migrations only add indexes to a new database. Run them too if you expect a lot of data.

### Upgrade an existing database

Run the files in `backend/db/migrations/` that you have not applied yet, in the order of their names.
Nothing records which ones ran, so keep a note. Make a backup first.

### Change the schema

1. Add a file `migrations/YYYY-MM-DD_what_it_does.sql`. Write it so that running it twice does no harm,
   for example with `if not exists`.
2. Make the same change in `schema.sql`, so new databases get it.
3. Update the validators, the `*.openapi.js` file and the document of the feature.

### Fill it with data

| Command, in `backend/` | Result |
| --- | --- |
| `npm run seed` | A small school with the demo logins. Also works from the top folder |
| `npm run populate -- --dry-run` | Shows what `populate` would write |
| `npm run populate -- --profile=small` | Generated data; other sizes are `tiny`, `medium`, `large` and `huge` |

Both write to the project named in `backend/.env`. To start over, reset the database in Supabase and apply the
schema again.
