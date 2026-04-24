# School Management System — Workspace Technical Guide

This README is intentionally placed at the workspace root (outside `school-management-system/`) and documents the system end to end with implementation-level detail and operational best practices.

## Table of Contents

- [1) Workspace Layout](#1-workspace-layout)
- [2) System Scope](#2-system-scope)
- [3) Architecture Overview](#3-architecture-overview)
- [4) Prerequisites](#4-prerequisites)
- [5) Environment Configuration](#5-environment-configuration)
- [6) Local Development Runbook](#6-local-development-runbook)
- [7) Backend: Feature and Functionality Detail](#7-backend-feature-and-functionality-detail)
- [8) Frontend: Feature and Functionality Detail](#8-frontend-feature-and-functionality-detail)
- [9) End-to-End Feature Flows](#9-end-to-end-feature-flows)
- [10) Security, Validation, and Performance](#10-security-validation-and-performance)
- [11) Testing and Quality Gates](#11-testing-and-quality-gates)
- [12) Troubleshooting](#12-troubleshooting)
- [13) Deployment Guidance](#13-deployment-guidance)

## 1) Workspace Layout

```text
school managemenr/
├── README.md                              # this document
├── school_management_mvp_fixed.md
└── school-management-system/
  ├── README.md
  ├── backend/
  │   ├── package.json
  │   ├── .env.example
  │   ├── db/
  │   │   ├── schema.sql
  │   │   └── migrations/
  │   ├── scripts/
  │   ├── src/
  │   └── test/
  ├── frontend/
  │   ├── package.json
  │   ├── angular.json
  │   ├── playwright.config.ts
  │   └── src/
  └── docs/
```

## 2) System Scope

Role-based school management and lightweight LMS for a single school.

### User Roles
- Admin
- Teacher
- Student
- Parent

### Core Domains Implemented
- Identity, access control, and user provisioning
- Academics (classes, subjects, class-subject mappings, enrollments)
- Teaching and learning (assignments, materials, submissions, quizzes)
- Attendance and grading
- Report cards and transcripts
- Calendar events and timetables
- Discussions and announcements
- Fee and billing management (invoices/payments)
- Direct messaging (inbox/thread model)
- Leave and absence requests
- Notifications
- Analytics dashboards
- Library/asset management

## 3) Architecture Overview

### Frontend (Angular)
- Feature-oriented routing and UI under `frontend/src/app`.
- Role-specific workspaces under `features/*`.
- Shared platform services in `core/` (auth, API, caching, layout).
- Charting support (`chart.js`, `ng2-charts`) for analytics.

### Backend (Express)
- REST API with route/controller/service-model pattern under `backend/src`.
- Middleware stack includes auth, role checks, request validation, rate limiting, and response caching.
- Integrates with Supabase for auth and PostgreSQL storage.

### Data Layer
- SQL-first schema in `backend/db/schema.sql`.
- Incremental migrations in `backend/db/migrations`.
- Domain tables include billing, direct messages, leave requests, notifications, analytics-related data, and assets.

## 4) Prerequisites

Best-practice local baseline:
- Node.js LTS (recommended: Node 20 or 22)
- npm 10+
- Supabase project configured and reachable
- Linux/macOS shell (commands below use POSIX style)

## 5) Environment Configuration

Create `school-management-system/backend/.env` from `backend/.env.example`.

Required backend variables:
- `PORT` (default: `5000`)
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CLIENT_URL` (frontend origin, e.g. `http://localhost:4200`)

Optional backend variables:
- `STORAGE_MATERIALS_BUCKET` (default `school-materials`)
- `STORAGE_SUBMISSIONS_BUCKET` (default `school-submissions`)
- `MAX_UPLOAD_BYTES` (default `10485760`)

Frontend runtime API target:
- `FRONTEND_API_URL` is read during `prestart`/`prebuild` from `frontend/scripts/generate-app-config.mjs`.
- For local proxy mode, use `/api`.

## 6) Local Development Runbook

### Step 1: Prepare database
1. Apply `backend/db/schema.sql` in Supabase SQL editor.
2. Apply migration scripts in `backend/db/migrations` (ordered by filename) if needed.

### Step 2: Start backend

```bash
cd school-management-system/backend
npm install
npm run dev
```

### Step 3: Seed demo data (optional but recommended)

```bash
cd school-management-system/backend
npm run seed
```

### Step 4: Start frontend

```bash
cd school-management-system/frontend
npm install
npm start
```

### Step 5: Verify core behavior
- Authenticate as each role.
- Confirm role-specific navigation and data scoping.
- Smoke-test billing, messaging, leaves, analytics, and assets pages.

## 7) Backend: Feature and Functionality Detail

All routes are in `backend/src/routes` and mounted in `backend/src/app.js`.

### 7.1 Authentication and Authorization
- `auth.routes.js`: login/session endpoints.
- `auth.middleware.js`: protected route enforcement.
- `role.middleware.js`: role-based authorization checks.
- Outcome: only authorized roles can access feature APIs.

### 7.2 Users and Profiles
- `user.routes.js`: user administration and management.
- `student.routes.js`, `teacher.routes.js`, `parent.routes.js`: role-specific profile and data access.
- Parent-child relationship support enables guardians to view linked student data.

### 7.3 Academic Master Data
- `class.routes.js`, `subject.routes.js`, `classSubject.routes.js`, `enrollment.routes.js`.
- Handles class creation, subject assignment, and enrollment lifecycle.

### 7.4 Teaching and Learning Operations
- `assignment.routes.js`: create/list/update assignments.
- `submission.routes.js`: student submission handling and review.
- `material.routes.js`: educational materials and file references.
- `uploaded file` workflows support learning artifacts and submission files.

### 7.5 Quiz System
- `quiz.routes.js`: quiz definition and scheduling.
- `quizBankQuestion.routes.js`: question bank creation and management.
- `quizAttempt.routes.js`: attempts, scoring, and review.
- Supports auto-graded flows and manual evaluation paths.

### 7.6 Attendance, Grades, and Reports
- `attendance.routes.js`: attendance register and updates.
- `grade.routes.js`: grade capture and retrieval.
- `reportCard.routes.js`: report-card and transcript-style endpoints.

### 7.7 Communication and Collaboration
- `announcement.routes.js`: school/class announcements.
- `discussion.routes.js`: threaded classroom discussions.
- `directMessage.routes.js`: direct inbox and conversation threads.
- `notification.routes.js`: unread/read notifications and feed retrieval.

### 7.8 Administrative Extensions
- `invoice.routes.js`, `payment.routes.js`: fee and payment lifecycle.
- `leaveRequest.routes.js`: leave submission, review, and decision flows.
- `asset.routes.js`: library/asset listing and assignment operations.
- `analytics.routes.js`: aggregated KPI data for dashboards.
- `calendarEvent.routes.js`, `timetableEntry.routes.js`: time planning and scheduling.

### 7.9 Backend Non-Functional Controls
- Validation: Zod-backed request validation middleware.
- Rate limiting: route-level and global throttling to reduce abuse.
- Caching: in-memory response caching for selected GET endpoints.
- Error handling: centralized error middleware for consistent API responses.
- Logging: request logging with morgan-style middleware patterns.

## 8) Frontend: Feature and Functionality Detail

Frontend root: `frontend/src/app`.

### 8.1 Core Platform (`core/`, `shared/`, `components/`)
- Auth state handling and route guards.
- Shared API abstraction and request caching.
- Role-aware sidebar and shell layout.
- Notification bell and reusable UX primitives.

### 8.2 Role-Based Workspaces

#### Admin (`features/admin`)
- School-level operations and configuration screens.
- User/staff/student data administration.
- Access to financial and analytics views.

#### Teacher (`features/teacher`)
- Attendance, assignment/material publishing, grading, and quiz workflows.
- Classroom operations tied to assigned classes/subjects.
- Access to leave and analytics views where route permissions allow.

#### Student (`features/student`)
- Learning content consumption.
- Assignment submission and quiz participation.
- Self-service attendance, grades, and report visibility.

#### Parent (`features/parent`)
- Child-linked academic monitoring.
- Financial visibility (invoices/payments).
- Read-focused guardian portal workflows.

### 8.3 Cross-Role Feature Modules
- `features/billing`: admin and parent financial interfaces.
- `features/messaging`: inbox/thread and message composition flow.
- `features/leaves`: leave form and review queue.
- `features/assets`: asset records and operational management.
- `analytics/`: chart-driven KPI dashboards.

### 8.4 Frontend Runtime Behavior
- Proxy mode (`proxy.conf.json`) routes `/api` to backend in local development.
- Runtime config generation runs automatically on `npm start` and `npm run build`.
- Route structure enforces role-specific page visibility.

## 9) End-to-End Feature Flows

### 9.1 Billing (Admin + Parent)
1. Admin creates or manages invoices via billing APIs.
2. Payments are recorded and linked to invoices.
3. Parent portal shows child-related financial records.

### 9.2 Messaging
1. User opens inbox.
2. Frontend retrieves conversation list.
3. Thread messages are loaded and new messages are persisted to direct-message endpoints.

### 9.3 Leave Requests
1. Requester submits leave request with reason and dates.
2. Reviewer sees queue and updates status.
3. Approval path can trigger attendance-related state handling.

### 9.4 Notifications
1. System events trigger notification creation.
2. Notification bell fetches unread/read feed.
3. User marks notifications as read from the UI.

### 9.5 Analytics
1. Dashboard calls aggregate endpoints.
2. API returns grouped attendance/grade/finance metrics.
3. Angular charts render trend and summary cards.

## 10) Security, Validation, and Performance

Best-practice controls currently in place:
- Auth middleware on protected APIs.
- Role-based authorization per endpoint group.
- Input validation using schema validators.
- Rate limiting on sensitive routes (auth/messaging/payments).
- Response caching for repeated read-heavy GET endpoints.

Recommended operational hardening for production:
- Use strong, rotated Supabase service credentials.
- Restrict CORS to known frontend origins.
- Keep Node runtime on LTS.
- Monitor cache hit/miss and memory usage over time.

## 11) Testing and Quality Gates

### Backend tests

```bash
cd school-management-system/backend
npm run test
```

### Frontend build

```bash
cd school-management-system/frontend
npm run build
```

### Frontend e2e

```bash
cd school-management-system/frontend
npx playwright install chromium
npm run test:e2e
```

Suggested release gate:
1. Backend tests pass.
2. Frontend build succeeds.
3. E2E role-login smoke tests pass.

## 12) Troubleshooting

### Port already in use (`EADDRINUSE`)
- Another process is already bound to backend port (usually `5000`).
- Stop the old process, then restart backend.

### Backend process exits immediately
- Validate `backend/.env` values and Supabase connectivity.
- Confirm schema and migrations are applied.

### Frontend cannot reach API
- Confirm backend is running.
- Check `FRONTEND_API_URL` and proxy configuration.
- Verify `CLIENT_URL` in backend env matches frontend origin.

### Inconsistent role data visibility
- Validate login role and linked profile records.
- Re-check role middleware and relationship data (teacher assignments, parent-child links).

## 13) Deployment Guidance

### Backend
- Start command: `npm start`
- Ensure all required env vars are set.
- Keep secrets in deployment secret manager (never commit `.env`).

### Frontend
- Build command: `npm run build`
- Set runtime API base through `FRONTEND_API_URL`.
- Ensure backend CORS and frontend origin are aligned.

---

## Related Project Docs

- `school-management-system/README.md`
- `school-management-system/backend/README.md`
- `school-management-system/frontend/README.md`
