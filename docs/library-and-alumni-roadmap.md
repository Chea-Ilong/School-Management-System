# Roadmap Addendum: Advanced Library + Alumni CRM & Events

## Scope
This document defines implementation-ready MVP scopes for:
1. Advanced Library Management (physical books)
2. Alumni CRM & Events

It is aligned with the current stack and structure:
- Frontend: Angular (feature-based)
- Backend: Express + controller/model/service style
- DB: PostgreSQL (Supabase)

---

## 1) Advanced Library Management

### Goals
- Manage physical library inventory and copies.
- Support barcode-based lookup/check-out/check-in.
- Enforce due dates and overdue fines.
- Provide role-appropriate views for admin, librarian (admin for MVP), teacher, and student.

### MVP Feature Set
- Catalog management: create/update/archive book titles.
- Copy management: multiple physical copies per title with barcode + status.
- Circulation: check-out, renew, return.
- Overdue automation: daily fine accrual job + overdue flags.
- Fine settlement: mark fine as paid/waived with audit trail.
- Basic reports: currently borrowed, overdue, top borrowed titles.

### Data Model (MVP)

```sql
create table library_books (
  id uuid primary key default gen_random_uuid(),
  isbn text,
  title text not null,
  author text,
  publisher text,
  publication_year int,
  category text,
  shelf_location text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table library_book_copies (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references library_books(id) on delete cascade,
  barcode text unique not null,
  condition text,
  status text not null check (status in ('available','checked_out','reserved','lost','maintenance')),
  acquired_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table library_loans (
  id uuid primary key default gen_random_uuid(),
  copy_id uuid not null references library_book_copies(id),
  borrower_user_id uuid not null references users(id),
  borrower_role text not null check (borrower_role in ('student','teacher')),
  checked_out_by uuid not null references users(id),
  checked_out_at timestamptz not null default now(),
  due_at timestamptz not null,
  returned_at timestamptz,
  renewed_count int not null default 0,
  status text not null check (status in ('active','returned','overdue','lost')),
  created_at timestamptz not null default now()
);

create table library_fines (
  id uuid primary key default gen_random_uuid(),
  loan_id uuid not null references library_loans(id) on delete cascade,
  amount numeric(10,2) not null default 0,
  currency text not null default 'USD',
  status text not null check (status in ('pending','paid','waived')),
  reason text,
  assessed_at timestamptz not null default now(),
  settled_at timestamptz,
  settled_by uuid references users(id)
);
```

### Backend API (MVP)
Suggested new route modules:
- `backend/src/modules/library/libraryBook.routes.js`
- `backend/src/modules/library/libraryLoan.routes.js`
- `backend/src/modules/library/libraryFine.routes.js`

Key endpoints:
- `GET /library/books`, `POST /library/books`, `PUT /library/books/:id`
- `POST /library/books/:id/copies`, `PUT /library/copies/:copyId`
- `GET /library/copies/by-barcode/:barcode`
- `POST /library/loans/checkout`
- `POST /library/loans/:id/renew`
- `POST /library/loans/:id/return`
- `GET /library/loans?status=active|overdue|returned`
- `GET /library/fines`, `POST /library/fines/:id/settle`

### Frontend (Angular)
Suggested new feature folder:
- `frontend/src/app/features/library/`

MVP pages:
- Admin/Librarian:
  - Catalog & copies
  - Circulation desk (barcode search + checkout/return)
  - Overdues and fines
- Student/Teacher:
  - My borrowed books
  - My fines

### Automation
- Daily cron job (backend script) to:
  - mark active loans as overdue when `due_at < now()`
  - increment fine amounts using configured rule (e.g., per-day amount)

### RBAC
- Admin: full CRUD + settle fines.
- Teacher/Student: read own loans/fines only.

---

## 2) Alumni CRM & Events

### Goals
- Keep graduates connected to the school.
- Support alumni profile + engagement lifecycle.
- Enable event registration and donations.
- Provide alumni access to transcript/certificate requests.

### MVP Feature Set
- Alumni profile activation (from student graduation).
- Alumni directory (admin-only management, alumni self-edit subset).
- Events: publish event, RSVP/register.
- Donations: create donation intent and track payment status.
- Transcript/certificate request submission and status tracking.

### Data Model (MVP)

```sql
create table alumni_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  graduation_year int,
  program text,
  current_company text,
  current_title text,
  location text,
  linkedin_url text,
  bio text,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table alumni_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  capacity int,
  registration_deadline timestamptz,
  status text not null check (status in ('draft','published','closed')),
  created_by uuid not null references users(id),
  created_at timestamptz not null default now()
);

create table alumni_event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references alumni_events(id) on delete cascade,
  alumni_id uuid not null references alumni_profiles(id) on delete cascade,
  status text not null check (status in ('registered','cancelled','attended')),
  registered_at timestamptz not null default now(),
  unique(event_id, alumni_id)
);

create table alumni_donations (
  id uuid primary key default gen_random_uuid(),
  alumni_id uuid not null references alumni_profiles(id),
  amount numeric(10,2) not null,
  currency text not null default 'USD',
  purpose text,
  payment_provider text,
  payment_reference text,
  status text not null check (status in ('pending','completed','failed','refunded')),
  donated_at timestamptz,
  created_at timestamptz not null default now()
);

create table alumni_document_requests (
  id uuid primary key default gen_random_uuid(),
  alumni_id uuid not null references alumni_profiles(id),
  request_type text not null check (request_type in ('transcript','certificate')),
  notes text,
  status text not null check (status in ('submitted','processing','ready','rejected')),
  fulfilled_by uuid references users(id),
  fulfilled_at timestamptz,
  created_at timestamptz not null default now()
);
```

### Backend API (MVP)
Suggested new routes:
- `backend/src/modules/alumni/alumniProfile.routes.js`
- `backend/src/modules/alumni/alumniEvent.routes.js`
- `backend/src/modules/alumni/alumniDonation.routes.js`
- `backend/src/modules/alumni/alumniDocumentRequest.routes.js`

Key endpoints:
- Profiles: `GET/PUT /alumni/me`, `GET /alumni/directory` (admin)
- Events: `GET /alumni/events`, `POST /alumni/events` (admin), `POST /alumni/events/:id/register`
- Donations: `POST /alumni/donations`, `GET /alumni/donations/me`
- Documents: `POST /alumni/doc-requests`, `GET /alumni/doc-requests/me`, admin status updates

### Frontend (Angular)
Suggested new feature folder:
- `frontend/src/app/features/alumni/`

MVP pages:
- Alumni:
  - Dashboard (events + recent activity)
  - My Profile
  - Events (browse/register)
  - Donations
  - My Document Requests
- Admin:
  - Alumni directory
  - Event management
  - Donation report summary
  - Document request queue

### RBAC
- Alumni role (new role): own profile/events/donations/requests.
- Admin: full visibility and management.

---

## Suggested Delivery Sequence

### Sprint A (Library Core)
- DB migrations for books/copies/loans/fines.
- Admin circulation UI + borrower self-view.
- Checkout/return with due-date calculation.

### Sprint B (Library Automation)
- Overdue fine accrual job.
- Fine settlement + reporting.

### Sprint C (Alumni Foundation)
- Add `alumni` role and profile onboarding flow.
- Alumni profile + event publish/register.

### Sprint D (Alumni Engagement)
- Donations and document request workflows.
- Admin CRM dashboards and exports.

---

## Test Coverage Additions

### Backend
- Loan lifecycle (checkout → renew → return).
- Overdue/fine accrual rules.
- Alumni event registration constraints.
- Donation and document request state transitions.

### E2E (Playwright)
- Library: barcode checkout + overdue visibility + fine settlement.
- Alumni: register event + submit donation + request transcript.
- Admin: audit log entries for checkout/return, fine settlement, event publication.

---

## Notes for Existing Codebase Fit
- Reuse current patterns: CRUD controllers, role guards, pagination/filter APIs, CSV export conventions.
- Reuse existing billing pattern for donations/fines where possible.
- Keep phase-1 implementation minimal: avoid reservations/waitlists/recommendation engines until core circulation and alumni workflows are stable.
