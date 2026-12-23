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
  "assigned_date": "2026-03-31T10:00:00.000Z",
  "due_date": "2026-06-30T00:00:00.000Z"
}
```

Creates an `asset_assignments` row linking the asset to a user.

---

## Two tables, two different status vocabularies

This is the main trap in the module:

| Table | Column | Allowed values |
| --- | --- | --- |
| `assets` | `status` | `available`, **`assigned`**, `maintenance`, `lost`, `retired` |
| `asset_assignments` | `status` | **`active`**, `returned`, `overdue` |

`assigned` is valid for an **asset** and invalid for an **assignment**; `active` is the
reverse. Writing an assignment with `status: 'assigned'` violates the CHECK constraint and —
because `23514` is unmapped by `normalizeError` — surfaces as an opaque **500**.

Note also the column name: the assignment date column is **`assigned_date`**, not
`assignment_date`.

---

## The two tables are not kept in sync

Creating an assignment does **not** update `assets.status` to `assigned`, and returning an
item does not set it back to `available`. Nothing reconciles them.

Consequently "is this laptop out?" has two possible answers depending on which table you
ask, and they can disagree. A caller that needs the truth should look at
`asset_assignments` for an open row (`return_date IS NULL`) rather than trusting
`assets.status`.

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

There is **no unique constraint** preventing the same asset being assigned to two people
simultaneously.

---

## Error reference

| Status | Cause |
| --- | --- |
| 400 | Validation failure |
| 403 | Any non-admin caller |
| 404 | Asset id does not exist |
| 409 | `serial_number` already in use |
| 500 | A status value from the wrong vocabulary — CHECK violation, unmapped |

---

## Key files

| File | Responsibility |
| --- | --- |
| `src/modules/assets/asset.routes.js` | Routes; router-level admin gate |
| `src/modules/assets/asset.controller.js` | CRUD plus `assignAsset` |
| `src/modules/assets/asset.model.js` | Generic CRUD models |

---

## Gotchas

- **`assigned_date`, not `assignment_date`.**
- **`assigned` vs `active`** — the two status vocabularies above.
- **Nothing reconciles asset status with assignments.**
- **`overdue` is never set automatically**; no job compares `due_date` to now.
- Deleting a user cascades their assignment history away.
