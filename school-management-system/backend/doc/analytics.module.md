# Analytics Module

Read-only aggregated metrics for dashboards. No writes and no tables of its own — it reads
the operational tables plus a set of rollups.

---

## Endpoints

Router-level gate: `requireAuth`, then `requireRole('admin', 'teacher')`.

| Method | Path | Roles | Returns |
| --- | --- | --- | --- |
| GET | `/api/analytics/attendance-trends` | admin, teacher | attendance rate over time |
| GET | `/api/analytics/grade-distributions` | admin, teacher | counts per grade band |
| GET | `/api/analytics/monthly-revenue` | **admin only** | collected revenue by month |
| GET | `/api/analytics/enrollment-trends` | admin, teacher | enrolments over time |
| GET | `/api/analytics/assignment-completion` | admin, teacher | submitted vs outstanding |
| GET | `/api/analytics/quiz-performance` | admin, teacher | quiz score aggregates |
| GET | `/api/analytics/top-performing-students` | admin, teacher | ranked students |
| GET | `/api/analytics/attendance-summary` | admin, teacher | present/absent/late/excused totals |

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

Endpoints return a flat series that charts consume directly:

```json
{
  "success": true,
  "data": [
    { "label": "2026-03", "value": 87.5, "group": "attendance" },
    { "label": "2026-04", "value": 91.2, "group": "attendance" }
  ]
}
```

`grade-distributions` uses bands as labels (`{ "label": "A", "value": 12 }`).

An empty school returns an **empty array, not an error**, so chart code must handle
zero-length data rather than assuming at least one point.

---

## Data sources

Reads across `attendance`, `grades`, `enrollments`, `assignments`, `submissions`,
`quiz_attempts` and `payments`, plus the `analytics_*` rollups introduced by
`db/migrations/2026-04-01_add_analytics_rollups.sql`.

**Some rollups exist only in that migration and not in `schema.sql`.** A database created
from `schema.sql` alone can therefore be missing them, and the affected endpoints fail. Apply
`db/migrations/` in filename order when provisioning.

---

## Error reference

| Status | Cause |
| --- | --- |
| 403 | A student or parent calling any route; a teacher calling `monthly-revenue` |
| 400 | A missing rollup view (surfaced from PostgREST) |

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
- Every endpoint is a plain aggregate with no date-range parameters; the window is fixed by
  the query.
