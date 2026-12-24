# Assets Module

Inventory of physical items — laptops, books, equipment — and their assignment to users.
Entirely admin-facing: no other role can read or write anything here.

---

## Endpoints

Every route is behind `requireAuth` **and** a router-level `requireRole('admin')`.

| Method | Path | Handler |
| --- | --- | --- |
| GET | `/api/assets` | `list` |
| POST | `/api/assets` | `create` |
| GET | `/api/assets/:id` | `getById` |
| PUT | `/api/assets/:id` | `update` |
| DELETE | `/api/assets/:id` | `remove` |
| POST | `/api/assets/:id/assign` | `assignAsset` |
| POST | `/api/assets/:id/return` | `returnAsset` |

`/api/assets` is on the response-cache allowlist.

---

### `POST /api/assets`

```json
{
  "name": "Dell Latitude 5400",
  "asset_type": "laptop",
  "serial_number": "DL5400-7788",
  "description": "Staff loan pool",
  "purchase_date": "2025-09-01"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `name` | yes | non-empty |
| `asset_type` | yes | `laptop` \| `book` \| `equipment` \| `other` |
| `serial_number` | no | **unique** if supplied |
| `status` | no | `available` \| `assigned` \| `maintenance` \| `lost` \| `retired` |
| `purchase_date` | no | `YYYY-MM-DD` |

---

### `POST /api/assets/:id/assign`

```json
{
  "user_id": "99999999-9999-4999-8999-999999999999",
  "due_date": "2026-06-30T00:00:00.000Z"
}
```

| Field | Required | Rule |
| --- | --- | --- |
| `user_id` | yes | an existing user |
| `assigned_date` | no | defaults to now |
| `due_date` | no | when the item should come back |

Three writes, in this order:

1. a new `active` row in `asset_assignments`, with `assigned_by` set to the admin
2. any earlier open row for the asset becomes `returned`, with `return_date` set to now
3. the asset's own `status` becomes `assigned`

They do not share a transaction. If the first is rejected nothing changes; if a later one
fails, assigning the asset again repairs it.

---

## Two tables, two different status vocabularies

This is the main trap in the module:

| Table | Column | Allowed values |
| --- | --- | --- |
| `assets` | `status` | `available`, **`assigned`**, `maintenance`, `lost`, `retired` |
| `asset_assignments` | `status` | **`active`**, `returned`, `overdue` |

`assigned` is valid for an **asset** and invalid for an **assignment**; `active` is the
reverse. The CHECK constraints reject a value from the wrong list.

Note also the column name: the assignment date column is **`assigned_date`**, not
`assignment_date`.

---

### `POST /api/assets/:id/return`

```json
{ "condition_on_return": "Small scratch on the lid." }
```

The body is optional. The open assignment becomes `returned`, with `return_date` set to now,
and the asset becomes `available`. An asset marked `lost`, `retired` or `maintenance` in the
meantime keeps that status. Answers 409 when the asset is not assigned.

Changing `status` through `PUT /api/assets/:id` does not touch the assignment. Use the two
endpoints above to hand items out and take them back.

---

## Data model

### `assets`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `name` | text | NOT NULL |
| `asset_type` | text | NOT NULL, CHECK `laptop` \| `book` \| `equipment` \| `other` |
| `serial_number` | text | **UNIQUE**, nullable |
| `description` | text | nullable |
| `status` | text | NOT NULL default `available`, CHECK — five values |
| `purchase_date` | date | nullable |

`serial_number` is unique **but nullable**, so many assets may have none while no two may
share one.

### `asset_assignments`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | uuid | PK |
| `asset_id` | uuid | NOT NULL → `assets(id)` CASCADE |
| `user_id` | uuid | NOT NULL → `users(id)` CASCADE |
| `assigned_date` | timestamptz | NOT NULL default `now()` |
| `due_date` | timestamptz | nullable |
| `return_date` | timestamptz | nullable |
| `status` | text | NOT NULL default `active`, CHECK `active` \| `returned` \| `overdue` |
| `condition_on_checkout` | text | nullable |
| `condition_on_return` | text | nullable |
| `assigned_by` | uuid | → `users(id)` SET NULL |

There is **no unique constraint** on open assignments. The assign endpoint closes the earlier
one, but two requests at the same moment could both stay open.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure, or any database error: this model reports them all as 400 |
| 403 | Any non-admin caller |
| 404 | Asset id does not exist |
| 409 | Returning an asset that is not assigned |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/assets/asset.routes.js` | Routes; router-level admin gate |
| `src/modules/assets/asset.controller.js` | CRUD plus `assignAsset` |
| `src/modules/assets/asset.model.js` | Generic CRUD models |

---

## Gotchas

- **A duplicate `serial_number` answers 400**, not the usual 409.
- **`assigned` vs `active`** — the two status vocabularies above.
- **Setting `status` with `PUT` does not open or close an assignment.** See above.
- **The list takes `limit` and `cursor` only.** Filters and sorting are ignored.
- **`overdue` is never set automatically**; no job compares `due_date` to now.
- Deleting a user cascades their assignment history away.
