# Analytics Module

Read-only aggregated metrics for dashboards. No writes and no tables of its own — it reads
the operational tables plus a set of rollups.

---

## Endpoints

Router-level gate: `requireAuth`, then `requireRole('admin', 'teacher')`.

| Method | Path | Roles | Returns |
| --- | --- | --- | --- |
| GET | `/api/analytics/attendance-trends` | admin, teacher | present, absent and late counts per day |
| GET | `/api/analytics/grade-distributions` | admin, teacher | number of grades per letter |
| GET | `/api/analytics/monthly-revenue` | **admin only** | completed payments per month |
| GET | `/api/analytics/enrollment-trends` | admin, teacher | new enrollments per month |
| GET | `/api/analytics/assignment-completion` | admin, teacher | assignments with at least one submission |
| GET | `/api/analytics/quiz-performance` | admin, teacher | average score, attempts and pass rate |
| GET | `/api/analytics/top-performing-students` | admin, teacher | the ten highest average grades |
| GET | `/api/analytics/attendance-summary` | admin, teacher | attendance rate today, this week and overall |

All accept `class_id`, `subject_id`, `start_date` and `end_date`, except `monthly-revenue`,
which only reads the two dates.

---

## Scoping

The academic endpoints scope to the caller through `getScopedClassIds` / `applyClassScope`:

| Caller | Sees |
| --- | --- |
| admin | the whole school |
| teacher | only their assigned classes |

**`monthly-revenue` is the exception.** It carries an explicit `requireRole('admin')` on the
route, overriding the router-level admin+teacher gate, because school-wide revenue has no
class dimension a teacher could legitimately be scoped to. Without that override every
teacher could read total school income.

---

## Revenue counts completed payments only

`monthly-revenue` sums `payments.amount` where `status = 'completed'`. A parent-submitted
payment is recorded as `pending` (see [Billing](billing.module.md)) and therefore does not
appear until an admin settles it. Revenue reflects money confirmed received, not money
claimed.

---

## Response shape

Each endpoint has its own shape, and the charts do the conversion:

| Endpoint | `data` |
| --- | --- |
| `attendance-trends` | `{ "2026-03-31": { "present": 28, "absent": 1, "late": 1 } }` |
| `grade-distributions` | `{ "A": 12, "B": 18, "C": 9, "D": 3, "F": 1 }` |
| `monthly-revenue`, `enrollment-trends` | `{ "2026-03": 51 }` |
| `assignment-completion` | `{ "assigned": 20, "submitted": 17, "completion_rate": 85 }` |
| `quiz-performance` | `{ "avg_score": 72.5, "attempts": 48, "pass_rate": 87.5 }` |
| `top-performing-students` | `[{ "student_id", "student_code", "full_name", "avg_score", "graded_items" }]` |
| `attendance-summary` | `{ "today_attendance_rate", "weekly_attendance_rate", "overall_attendance_rate", "records_today", "records_week" }` |

With no data the answer is an empty object or array, or zeroes, never an error.

---

## Data sources

Reads across `attendance`, `grades`, `enrollments`, `assignments`, `submissions`,
`quiz_attempts` and `payments`, plus the `analytics_*` rollups introduced by
`db/migrations/2026-04-01_add_analytics_rollups.sql`.

**The rollup views exist only in that migration, not in `schema.sql`.** On a database created
from `schema.sql` alone, `monthly-revenue` and `enrollment-trends` fail until the migration is
applied.

---

## Error reference

| Status | Cause |
| --- | --- |
| 403 | A student or parent calling any route; a teacher calling `monthly-revenue` |
| 400 | A rollup view is missing; `message` is the database error |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/analytics/analytics.routes.js` | Routes; router-level gate plus the admin-only revenue override |
| `src/modules/analytics/analytics.controller.js` | Aggregation, `getScopedClassIds` |
| `src/modules/analytics/analytics.model.js` | Queries, `applyClassScope` |

---

## Gotchas

- **`/api/analytics` is on the response-cache allowlist**, so repeated dashboard loads may
  be served from cache for up to `RESPONSE_CACHE_TTL_MS`. A newly posted grade may not move
  the chart immediately.
- **Teachers see a scoped denominator.** A teacher's "attendance rate" is over their classes
  only and will not match the admin figure.
- **Revenue is admin-only** — the single most important role distinction in this module.
- **Quiz figures are percentages** of each attempt's `max_score`. A pass is 50% or more.
- **`assignment-completion` counts assignments, not students.** One submission is enough for
  an assignment to count as submitted.
