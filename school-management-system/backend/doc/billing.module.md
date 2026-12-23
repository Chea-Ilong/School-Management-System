# Billing Module

Invoices raised against a user, and payments recorded against those invoices. Two route
groups, one lifecycle, and the strictest data scoping in the system — a billing leak exposes
other families' financial records.

---

## Endpoints

### Invoices — `/api/invoices`

| Method | Path | Roles | Handler |
| --- | --- | --- | --- |
| GET | `/api/invoices/admin` | admin | `adminList` — embeds `users(full_name, email)` |
| POST | `/api/invoices/admin` | admin | `create` |
| PUT | `/api/invoices/admin/:id` | admin | `update` |
| DELETE | `/api/invoices/admin/:id` | admin | `remove` |
| GET | `/api/invoices/parent` | parent | `parentList` — self + linked children |
| GET | `/api/invoices` | admin, parent, student, teacher | `list` — **scoped** |
| GET | `/api/invoices/:id` | admin, parent, student, teacher | `getById` — **scoped** |

### Payments — `/api/payments`

| Method | Path | Roles |
| --- | --- | --- |
| GET | `/api/payments/admin` | admin |
| POST | `/api/payments/admin` | admin |
| PUT | `/api/payments/admin/:id` | admin |
| DELETE | `/api/payments/admin/:id` | admin |
| GET | `/api/payments/parent` | parent |
| GET | `/api/payments` | admin, parent, student, teacher — **scoped** |
| POST | `/api/payments` | admin, parent, student, teacher — **scoped** |
| GET | `/api/payments/:id` | admin, parent, student, teacher — **scoped** |

`/api/payments` sits behind the **strict** rate limiter
(`RATE_LIMIT_STRICT_MAX`, default 60 per window).

---

## Billing scope

Every non-admin read and write resolves through
`accessService.getBillingScopeUserIds(appUser)`:

| Caller | Scope |
| --- | --- |
| admin | `null` — unrestricted |
| parent | own `users.id` **plus every linked child's `users.id`** |
| student | own `users.id` only |
| teacher | own `users.id` only |

Two properties matter:

1. **The scope is applied before any client filter.** `?user_id=` can only *narrow* within
   the scope. A `user_id` outside it returns **403**, it does not silently return nothing.
2. **Single rows go through `ensureCanAccessInvoice` / `ensureCanAccessPayment`.** The
   payment check resolves the parent invoice first, so payment access is derived from
   invoice ownership rather than duplicated.

The parent's child list comes from `student_parents` → `students.user_id`, so a parent with
no links sees only their own invoices.

---

### `GET /api/invoices` — scoped list

| Query param | Notes |
| --- | --- |
| `user_id` | Must be within the caller's scope, else 403 |
| `status` | `pending` \| `paid` \| `cancelled` \| `overdue` |
| `page`, `limit` | Cursor and offset paging |
| `sortBy` | one of `created_at`, `due_date`, `status`, `amount` |
| `sortOrder` | `asc` \| `desc` |
| `cursor` | `created_at` value for keyset paging |

**Response** — note this endpoint returns its own envelope shape, *not* the
`{ rows, meta }` used by the generic models:

```json
{
  "success": true,
  "data": {
    "data": [ { "id": "…", "user_id": "…", "amount": 1200, "status": "pending", "due_date": "2026-04-30" } ],
    "count": 42,
    "page": 1,
    "limit": 20,
    "nextCursor": "2026-03-01T09:00:00.000Z"
  }
}
```

---

### `POST /api/invoices/admin`

```json
{
  "user_id": "99999999-9999-4999-8999-999999999999",
  "title": "Term 2 Tuition",
  "amount": 1300,
  "due_date": "2026-05-30",
  "description": "Issued by the finance office."
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `user_id` | yes | UUID |
| `title` | yes | non-empty |
| `amount` | yes | float > 0 |
| `due_date` | yes | **`YYYY-MM-DD`** — a full timestamp is rejected |
| `status` | no | `pending` \| `paid` \| `cancelled` \| `overdue` |

---

### `POST /api/payments` — the important one

```json
{
  "invoice_id": "88888888-8888-4888-8888-888888888888",
  "amount": 1300,
  "payment_method": "card",
  "transaction_id": "txn_12345"
}
```

Only these four fields are read. Everything else in the body is discarded.

**Rules enforced server-side:**

| Rule | Failure |
| --- | --- |
| `invoice_id` present | 400 |
| Invoice is within the caller's billing scope | **403** |
| `amount` is a positive number | 400 |
| `amount` ≤ the invoice total | 400 |
| `status` | **ignored for non-admins — always written as `pending`** |

That last rule is the core of the design: **a client may record an intent to pay, never a
settled payment.** Only an admin (or a future gateway webhook) may write `completed`.
Without it, any authenticated user could post a one-cent "completed" payment and mark an
invoice settled.

---

## Payment lifecycle

```
parent POST /api/payments        → payment { status: 'pending' }
                                 → syncInvoiceStatus() → invoice stays 'pending'

admin  PUT /api/payments/admin/:id { status: 'completed' }
                                 → syncInvoiceStatus() → sums completed payments
                                 → covers invoice.amount? → invoice 'paid'
```

`syncInvoiceStatus(invoiceId)` runs after **create, update and delete** of a payment:

1. Load the invoice. If it is `cancelled`, do nothing.
2. Sum `amount` over that invoice's payments where `status = 'completed'`.
3. Set the invoice to `paid` if the sum covers `amount`, otherwise back to `pending`.

Because it runs on delete too, removing a completed payment correctly reverts the invoice.

---

## Data model

### `invoices`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `user_id` | uuid | NOT NULL → `users` CASCADE |
| `title` | text | NOT NULL |
| `description` | text | |
| `amount` | numeric(10,2) | NOT NULL |
| `status` | text | NOT NULL default `pending`, CHECK `pending` \| `paid` \| `cancelled` \| `overdue` |
| `due_date` | date | NOT NULL |

### `payments`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `invoice_id` | uuid | NOT NULL → `invoices` CASCADE |
| `amount` | numeric(10,2) | NOT NULL |
| `payment_method` | text | CHECK `card` \| `bank_transfer` \| `cash` \| `stripe` \| `paypal` |
| `payment_date` | timestamptz | NOT NULL default `now()` |
| `status` | text | NOT NULL default `completed`, CHECK `pending` \| `completed` \| `failed` |
| `transaction_id` | text | |

**`payments` has no unique constraint.** Nothing at the database level prevents a duplicate
payment row, which is why the client guards against double submission and why non-idempotent
requests are never retried (see [Platform](platform.module.md)).

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure; amount ≤ 0 or above the invoice total; malformed `due_date` |
| 403 | Invoice outside the caller's billing scope |
| 404 | Invoice or payment id does not exist |
| 429 | Strict rate limit on `/api/payments` |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/billing/invoice.routes.js`, `src/modules/billing/payment.routes.js` | Routes; admin paths registered before `/:id` |
| `src/modules/billing/invoice.controller.js` | Scoped list, admin and parent views |
| `src/modules/billing/payment.controller.js` | Scoped list, field whitelist |
| `src/modules/billing/payment.service.js` | `syncInvoiceStatus` |
| `src/shared/access/access.service.js` | `getBillingScopeUserIds`, `ensureCanAccessInvoice`, `ensureCanAccessPayment` |

---

## Gotchas

- **`due_date` is a `date`, not a timestamp.** The validator requires exactly
  `YYYY-MM-DD`.
- **`overdue` is never set automatically.** No job sweeps past-due invoices; the status only
  changes when someone writes it.
- **Route order.** `/admin` and `/parent` are literal segments registered before `/:id`. A
  new literal path added after `/:id` would be swallowed by the parameter route.
- **Two envelope shapes exist.** The billing lists return
  `{ data, count, page, limit, nextCursor }` inside `data`, unlike the generic
  `{ rows, meta }`.
- **Revenue analytics count completed payments only**, so parent-submitted pending payments
  do not appear in `monthly-revenue` until an admin settles them.
- Deleting a user cascades their invoices, and deleting an invoice cascades its payments —
  financial history is not preserved on delete.
