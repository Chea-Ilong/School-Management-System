# School Management System MVP

Single-school school-management and lightweight LMS MVP built with:
- Angular frontend
- Node.js + Express backend
- Supabase Auth, Postgres, and Storage

## Project Overview

This project covers the core workflows needed for a production-oriented school MVP:
- role-based authentication for admins, teachers, students, and parents
- class, subject, and enrollment management
- assignments, submissions, materials, and file uploads
- quizzes with question banks, attempt limits, auto-scoring, and manual review
- attendance and grading
- report cards and transcript access
- calendar events and recurring timetables
- class discussions
- admin user provisioning

This is not full Moodle parity. It is a pragmatic MVP focused on real school operations and lightweight LMS usage for a single school.

## Architecture

```text
Angular Frontend
  -> runtime config (FRONTEND_API_URL)
  -> HTTP API requests

Express Backend
  -> auth middleware
  -> role/access checks
  -> feature modules (controllers/services/models)

Supabase
  -> Auth for login/session identity
  -> Postgres for application data
  -> Storage for uploaded files
```

Request flow:
1. User signs in through the frontend
2. Frontend sends credentials to the backend
3. Backend authenticates against Supabase Auth
4. Backend resolves the matching app user and role profile
5. Protected API requests pass through auth and access-control middleware
6. Backend reads or writes Postgres rows and Storage objects through Supabase
7. Frontend renders role-scoped data for admin, teacher, student, or parent workspaces

## Monorepo Structure

- [backend/README.md](/home/long/Desktop/school%20managemenr/school-management-system/backend/README.md)
  Backend API, schema, env, migrations, seeding, and backend test workflow
- [backend/doc/](/home/long/Desktop/school%20managemenr/school-management-system/backend/doc/README.md)
  Per-feature backend documentation, one module per feature
- [frontend/README.md](/home/long/Desktop/school%20managemenr/school-management-system/frontend/README.md)
  Frontend app structure, runtime config, local development, and browser E2E workflow
- [backend/db/schema.sql](/home/long/Desktop/school%20managemenr/school-management-system/backend/db/schema.sql)
  Full database schema
- [docs/feature-audit.md](/home/long/Desktop/school%20managemenr/school-management-system/docs/feature-audit.md)
  Feature boundary and product audit

## Quick Start

1. Apply [schema.sql](/home/long/Desktop/school%20managemenr/school-management-system/backend/db/schema.sql) in Supabase
2. Configure [backend/.env.example](/home/long/Desktop/school%20managemenr/school-management-system/backend/.env.example) as `backend/.env`
3. Start the backend:

```bash
cd backend
npm install
npm run dev
```

4. Start the frontend:

```bash
cd frontend
npm install
npm start
```

5. Seed realistic demo data:

```bash
cd backend
npm run seed
```

6. Verify API docs and tests:

```bash
cd backend
npm test
```

Swagger endpoints:
- `http://localhost:5000/api/docs`
- `http://localhost:5000/api/openapi.json`

## Demo Accounts

- `admin@school.local / Admin123!`
- `teacher@school.local / Teacher123!`
- `science.teacher@school.local / Teacher123!`
- `english.teacher@school.local / Teacher123!`
- `student@school.local / Student123!`
- `parent@school.local / Parent123!`
- `daniel.parent@school.local / Parent123!`
- `maria.garcia@school.local / Student123!`
- `noah.lee@school.local / Student123!`
- `sara.kim@school.local / Student123!`

## Current Validation Status

Verified in the current codebase and live local integration:
- backend test suite passing (72 tests, including authorization regression coverage)
- frontend production build passing
- Playwright role-login smoke tests passing
- live admin, teacher, student, and parent API reads returning correctly scoped data
- live seeding completed successfully against Supabase

## API Documentation

Backend API documentation is available at runtime:
- Swagger UI: `http://localhost:5000/api/docs`
- OpenAPI JSON: `http://localhost:5000/api/openapi.json`

Documentation characteristics:
- Generated from mounted Express routes for broad route coverage.
- Includes Bearer-auth security definitions.
- Uses strict request/response schemas for main resource domains.
- Includes request and response examples for common operations.
- Includes multipart request contracts for upload flows.

The seed dataset is intentionally cross-domain for QA and demo flows, including:
- parent/student linking
- billing + payments
- direct messaging
- leave requests
- notifications
- asset assignments

## Deployment

- Frontend deployment notes: [frontend/README.md](/home/long/Desktop/school%20managemenr/school-management-system/frontend/README.md)
- Backend deployment notes: [backend/README.md](/home/long/Desktop/school%20managemenr/school-management-system/backend/README.md)

## Operational Notes

- This repo is intentionally single-tenant and single-school
- Uploaded files are stored in Supabase Storage
- Storage buckets are created automatically on first successful upload when the service role key is configured
- Production should use an LTS Node release, not Node `v25`
- Set `NODE_ENV` explicitly in every environment. Error-response stack traces and Swagger
  token persistence are enabled only for `development`, so an unset value keeps them off
- The database defines no row-level-security policies and the backend queries with the
  Supabase service-role key, so **all** access control is enforced in application code.
  See [backend/README.md](/home/long/Desktop/school%20managemenr/school-management-system/backend/README.md#security-validation-and-performance)
- Apply `backend/db/migrations/` in filename order when upgrading an existing database;
  `schema.sql` alone is only for a fresh install
