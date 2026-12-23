# Backend API — Technical Guide

Express backend for the School Management System. This service exposes role-protected REST APIs for school operations, LMS workflows, communication, billing, analytics, and assets.

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Run and Seed](#run-and-seed)
- [API Documentation (Swagger)](#api-documentation-swagger)
- [Feature and Functionality Breakdown](#feature-and-functionality-breakdown)
- [Security, Validation, and Performance](#security-validation-and-performance)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Deployment Notes](#deployment-notes)

## Overview

Backend responsibilities:
- Authenticate users and enforce role authorization
- Provide APIs for academic and LMS workflows
- Persist school data in Supabase Postgres
- Support file and storage workflows
- Provide analytics/notification/business workflow endpoints

## Technology Stack

- Node.js (ES modules)
- Express
- Supabase (Auth + Postgres + Storage)
- express-validator (request validation)
- express-rate-limit (API throttling)
- Node test runner + supertest (integration tests)

## Feature Documentation

Per-feature reference lives in [`doc/`](doc/README.md) — one `<feature>.module.md` per
module, covering endpoints, roles, data model, access rules and behavioural gotchas.
Start with [`doc/platform.module.md`](doc/platform.module.md) for the cross-cutting rules
(the three access-control layers, response envelope, caching, rate limiting, error mapping)
before adding an endpoint.

## Project Structure

```text
backend/
├── db/
│   ├── schema.sql
│   └── migrations/
├── doc/                    # per-feature documentation
├── scripts/
│   └── seed.mjs
├── src/
│   ├── modules/            # one folder per feature
│   ├── shared/             # code used by several modules
│   ├── app.js
│   └── server.js
├── test/
├── .env.example
└── package.json
```

Key folders:
- `src/modules/<feature>`: everything one feature owns, e.g. `modules/quizzes/`
  - `*.routes.js`: endpoint registration and middleware composition
  - `*.controller.js`: request/response orchestration
  - `*.service.js`: business logic
  - `*.model.js`: database access
  - `*.validators.js`: request validation rules
  - `*.openapi.js`: the feature's OpenAPI contracts
- `src/shared/access`: row-level permission checks, kept in one file for every feature
- `src/shared/crud`: base model and controller
- `src/shared/middlewares`: auth, role, validation, cache, error handling
- `src/shared/{config,docs,storage,utils,validation}`: environment, spec generation, uploads, helpers

A module may import another module's models and services, but not its controllers. The exception
is a route file mounting a nested read, such as `GET /students/:id/attendance`.

## Environment Configuration

Create `.env` from `.env.example`.

Required:
- `NODE_ENV` (`development`, `test`, or `production`). Set it explicitly: stack traces in
  error responses and Swagger token persistence are enabled **only** for `development`,
  so leaving it unset keeps both off.
- `PORT` (default `5000`)
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLIENT_URL` (frontend origin for CORS)

Optional:
- `STORAGE_MATERIALS_BUCKET` (default `school-materials`)
- `STORAGE_SUBMISSIONS_BUCKET` (default `school-submissions`)
- `MAX_UPLOAD_BYTES` (default `10485760`)
- `TRUST_PROXY` (`true` when running behind a reverse proxy/load balancer)
- `RESPONSE_CACHE_TTL_MS` (default `10000`)
- `RESPONSE_CACHE_MAX_ENTRIES` (default `2000`)
- `RATE_LIMIT_WINDOW_MS` (default `900000`)
- `RATE_LIMIT_DEFAULT_MAX` (default `300`)
- `RATE_LIMIT_STRICT_MAX` (default `60`)
- `RATE_LIMIT_MESSAGING_MAX` (default `600`)

Best practice:
- Never commit `.env`
- Rotate service-role credentials periodically
- Keep `CLIENT_URL` strict in production

## Database Setup

For a fresh environment:
1. Apply `db/schema.sql`.

For upgrades:
1. Apply SQL files in `db/migrations/` in filename order.

Recent feature migrations include:
- Materials and submissions
- Uploaded files
- Quizzes and question-bank depth
- Calendar and timetable
- Discussions and reporting support
- Parents
- Billing, messaging, leaves, notifications
- Assets
- Leave reviewer notes (`review_comment`)

## Run and Seed

Install dependencies:

```bash
npm install
```

Run development server:

```bash
npm run dev
```

Run production mode locally:

```bash
npm start
```

Run a reproducible concurrency load test (seeded teacher/student traffic mix):

```bash
npm run load:test
```

Optional tuning via environment variables:
- `LOAD_BASE_URL` (default `http://127.0.0.1:5000/api`)
- `LOAD_CONCURRENCY` (default `100`)
- `LOAD_DURATION_SEC` (default `60`)
- `LOAD_REQUEST_TIMEOUT_MS` (default `8000`)
- `LOAD_THINK_MIN_MS` / `LOAD_THINK_MAX_MS` (default `15` / `120`)

Seed demo data:

```bash
npm run seed
```

Seed output now includes quality relational demo data across modules:
- role accounts (admin, teacher, student, parent)
- parent-child links
- classes, enrollments, assignments, materials, quizzes, attempts, submissions, grades
- report cards and entries
- announcements, calendar events, discussions
- invoices, payments, direct messages, leave requests, notifications
- assets and asset assignments

Recommended reset workflow for clean QA data:
1. Re-apply `db/schema.sql` (or reset DB in Supabase)
2. Run `npm run seed`
3. Verify credentials printed by the seed script

## API Documentation (Swagger)

Live API docs are available after starting the backend:

- Swagger UI: `/api/docs`
- Raw OpenAPI JSON: `/api/openapi.json`

Local URLs:

- `http://localhost:5000/api/docs`
- `http://localhost:5000/api/openapi.json`

Implementation notes:
- OpenAPI paths are auto-generated from mounted Express routes.
- Swagger docs update automatically when route files are added or changed.
- Protected endpoints use Bearer auth in the spec.

Best-practice documentation features currently enabled:
- Stable `operationId` for generated endpoints.
- Reusable request/response component schemas.
- Route-specific request DTO mapping for create/update/custom actions.
- Route-specific response schema mapping for CRUD and custom flows.
- Multipart contracts for upload endpoints (`materials`, `submissions`).
- Request and response examples for major domains (auth, academics, billing, messaging, leaves, notifications, assets, analytics).

How to use Swagger UI effectively:
1. Open `/api/docs`.
2. Use **Authorize** and paste `Bearer <token>`.
3. Start with `/api/auth/login` to generate a token.
4. Use sample payloads in request examples to execute endpoints quickly.
5. Validate response contracts against frontend integration expectations.

OpenAPI contract maintenance guidance:
- Keep route mounts centralized in `src/app.js` so discovery stays complete.
- Update the module's `*.validators.js` and `*.openapi.js` when adding request fields; register a new module's file in `src/shared/docs/moduleDocs.js`.
- Add examples for new modules to keep docs executable for QA and frontend teams.
- Re-run backend tests after docs changes to ensure spec generation remains safe.

Swagger QA checklist:
1. Start backend with `npm start`
2. Open `http://localhost:5000/api/docs`
3. Confirm key tags appear (auth, users, students, parents, billing, messaging, notifications, assets, analytics)
4. Open `http://localhost:5000/api/openapi.json` and verify `paths` and `components.schemas` are populated

## Feature and Functionality Breakdown

All feature routes are mounted in `src/app.js`.

### 1) Auth and Access Control
- `auth.routes.js`
- Login/session APIs
- Protected route enforcement via auth middleware
- Role-based permissions via role middleware

### 2) Users and Role Profiles
- `user.routes.js`, `student.routes.js`, `teacher.routes.js`, `parent.routes.js`
- User administration and role-specific profile operations
- Parent-child relationship handling for guardian data views

### 3) Academic Structure
- `class.routes.js`, `subject.routes.js`, `classSubject.routes.js`, `enrollment.routes.js`
- Class creation, subject mapping, teacher assignment, enrollment workflows

### 4) Learning Workflows
- `assignment.routes.js`, `material.routes.js`, `submission.routes.js`
- Assignment lifecycle and submission review
- Material distribution and file-linked resources

### 5) Quiz System
- `quiz.routes.js`, `quizAttempt.routes.js`, `quizBankQuestion.routes.js`
- Quiz creation and attempt tracking
- Auto-score and manual review paths

### 6) Attendance, Grades, and Reports
- `attendance.routes.js`, `grade.routes.js`, `reportCard.routes.js`
- Attendance capture and updates
- Grade entry and retrieval
- Report-card/transcript APIs

### 7) Communication
- `announcement.routes.js`, `discussion.routes.js`, `directMessage.routes.js`, `notification.routes.js`
- Announcements and threaded discussion spaces
- Direct messaging conversations/threads
- Notification feed and read/unread workflows

### 8) Scheduling
- `calendarEvent.routes.js`, `timetableEntry.routes.js`
- Calendar event and timetable management

### 9) Billing
- `invoice.routes.js`, `payment.routes.js`
- Invoice management and payment recording
- Parent financial visibility support

### 10) Leave Management
- `leaveRequest.routes.js`
- Submission and approval queue processing
- Status updates with attendance-related handling

### 11) Analytics
- `analytics.routes.js`
- Aggregated KPI endpoints for attendance, grades, and finance metrics

### 12) Asset Management
- `asset.routes.js`
- Asset inventory and assignment/return operations

## Security, Validation, and Performance

Implemented controls:
- Auth middleware on protected routes
- Role authorization checks (coarse `requireRole` gates plus row-level `accessService` checks)
- express-validator request validation middleware
- Rate limiting on sensitive endpoints, keyed by client IP
- Response caching middleware for selected GET endpoints
- Centralized error middleware for consistent API errors

Because `db/schema.sql` defines no row-level-security policies and every query runs on the
Supabase service-role client, **all** authorization lives in application code. Any endpoint
returning or mutating a user-owned row needs a row-level check in `shared/access/access.service.js`
in addition to its `requireRole` gate — a role gate alone leaks other users' rows.

Rate limiting is keyed on client IP. It cannot key on the caller's identity, because the
limiters run before `requireAuth` and the only identity available at that point is an
unverified bearer token.

### Billing behaviour

- A payment submitted by any non-admin role is always recorded as `pending`, against an
  invoice in the caller's own billing scope, for at most the invoice total. An admin (or a
  future gateway webhook) settles it.
- Completing, updating or deleting a payment reconciles the parent invoice: once completed
  payments cover the invoice amount its status becomes `paid`, and it reverts otherwise.

Recommended operational checks:
- Audit denied-request and auth-failure logs
- Track cache hit ratio and memory usage
- Keep dependency versions updated

## Testing

Run integration tests:

```bash
npm test
```

Run targeted OpenAPI check (optional):

```bash
node --input-type=module -e "import app from './src/app.js'; import { generateOpenApiSpec } from './src/shared/docs/openapi.js'; const spec = generateOpenApiSpec(app); console.log(Object.keys(spec.paths).length);"
```

Coverage focus includes:
- Auth and role restrictions
- Scoped teacher/student/parent access
- Quiz scoring and attempt constraints
- Report generation paths
- Discussion locking behavior
- Multipart upload behavior

## Troubleshooting

### `EADDRINUSE`
- Backend port already in use.
- Stop the conflicting process or change `PORT`.

### Server exits on boot
- Check `.env` values and Supabase credentials.
- Confirm schema/migrations are applied.

### Permission errors in APIs
- Verify token role and route role guard.
- Verify teacher-class and parent-child link records.

## Deployment Notes

Common target: Render (or equivalent Node hosting).

Recommended settings:
- Build: `npm install`
- Start: `npm start`
- Root dir: `backend`

Production checklist:
- Use Node LTS
- Set required environment variables
- Keep `SUPABASE_SERVICE_ROLE_KEY` secure
- Ensure `CLIENT_URL` matches deployed frontend domain
