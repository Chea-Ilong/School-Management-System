# Frontend Application — Technical Guide

Angular frontend for the School Management System. It provides role-aware workspaces and feature modules for administration, teaching, student workflows, parent visibility, and cross-cutting modules like billing, messaging, leaves, analytics, notifications, and assets.

## Table of Contents

- [Overview](#overview)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Runtime Configuration](#runtime-configuration)
- [Run Locally](#run-locally)
- [Feature and Functionality Breakdown](#feature-and-functionality-breakdown)
- [Navigation and Access Model](#navigation-and-access-model)
- [Build, Test, and E2E](#build-test-and-e2e)
- [Troubleshooting](#troubleshooting)
- [Deployment Notes](#deployment-notes)

## Overview

Frontend responsibilities:
- Role-based UI routing and guarded access
- Data presentation and form workflows for all school domains
- Reusable app shell/navigation and shared UI components
- API integration with request caching and runtime-configurable base URL

## Technology Stack

- Angular 19
- Angular Router
- Reactive Forms
- Tailwind CSS
- Chart.js + ng2-charts
- Playwright (browser E2E)

## Project Structure

```text
frontend/
├── e2e/
├── scripts/
│   └── generate-app-config.mjs
├── src/
│   ├── app/
│   │   ├── core/
│   │   ├── features/       # one folder per feature
│   │   ├── routes/         # one route file per role
│   │   ├── shared/
│   │   └── app.routes.ts
│   ├── assets/
│   │   │   ├── auth/
│   │   │   ├── billing/
│   │   │   ├── leaves/
│   │   │   ├── messaging/
│   │   │   ├── parent/
│   │   │   ├── student/
│   │   │   └── teacher/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── shared/
│   │   └── app.routes.ts
│   ├── assets/
│   └── styles.css
├── angular.json
├── proxy.conf.json
├── playwright.config.ts
└── package.json
```

Key folders:
- `src/app/core`: auth, API client, interceptors, shell/layout, shared application services
- `src/app/features/<feature>`: one feature, e.g. `features/quizzes/`
  - `data/`: its API class and row types
  - `admin/`, `teacher/`, `student/`, `parent/`: its pages for each role
  - `components/`: pieces shared by those pages
- `src/app/routes`: the admin, teacher, student and parent route files
- `src/app/shared`: reusable components/models/utilities

## Runtime Configuration

Before `npm start` and `npm run build`, `prestart`/`prebuild` generate `src/assets/app-config.js`.

Supported variable:

| Variable | Default | Purpose |
| --- | --- | --- |
| `FRONTEND_API_URL` | `/api` | Backend API base URL |

Examples:

Use local proxy:

```bash
FRONTEND_API_URL=/api npm start
```

Use deployed backend:

```bash
FRONTEND_API_URL=https://your-backend.example.com/api npm run build
```

## Run Locally

Install and run:

```bash
npm install
npm start
```

Default behavior:
- Frontend served at `http://localhost:4200`
- API requests target `/api`
- Proxy forwards `/api` to backend on `http://localhost:5000`

## Feature and Functionality Breakdown

### 1) Core Platform
- Auth flow, route guards, and session-aware navigation
- Shared API service and request-cache integration
- Role-based sidebar and layout shell
- Global notification bell integration

### 2) Admin Workspace (`routes/admin.routes.ts`)
- School operations and management pages
- User/teacher/student administrative screens
- Class/subject oversight and governance workflows
- Access paths to analytics and financial modules

### 3) Teacher Workspace (`routes/teacher.routes.ts`)
- Attendance and grading workflows
- Assignment and material publication
- Quiz-related teaching operations
- Classroom reports and class-linked task views

### 4) Student Workspace (`routes/student.routes.ts`)
- Assignment and quiz participation workflows
- Material consumption and submission interactions
- Attendance/grade/report visibility

### 5) Parent Workspace (`routes/parent.routes.ts`)
- Child-linked tracking views
- Attendance and grade monitoring
- Financial visibility through billing integrations

### 6) Billing Module (`features/billing`)
- Admin financial dashboards and controls
- Parent financial summary and invoice/payment views

### 7) Messaging Module (`features/messaging`)
- Conversation list + thread display
- New message initiation flow
- Persistent inbox behavior across sessions

### 8) Leaves Module (`features/leaves`)
- Leave request submission form
- Review/approval queue interfaces
- Status-aware views for requester and reviewer roles

### 9) Assets Module (`features/assets`)
- Asset listing screens
- Asset lifecycle UI for assignment/return operations

### 10) Analytics Module (`features/analytics`)
- KPI cards and trend charts
- Attendance/grade/finance analytics views
- Chart.js-based visual reporting

## Navigation and Access Model

- Routes are role-scoped through auth + role guards.
- Sidebar menus are filtered by user role.
- Unauthorized routes are blocked and redirected according to auth state.
- Feature modules rely on backend role-scoped APIs for data safety.

## Build, Test, and E2E

Build production bundle:

```bash
npm run build
```

Unit tests are **not** currently runnable: `angular.json` defines no `test` target and the
project has no karma/jasmine dependency, so `npm test` (`ng test`) exits with
"Cannot determine project or target for command". The `*.spec.ts` files in the tree are
inert — do not treat the presence of a spec as coverage. Playwright E2E below is the only
working frontend test lane.

Install Playwright browser once:

```bash
npx playwright install chromium
```

Run E2E:

```bash
npm run test:e2e
```

E2E environment variables:
- `PLAYWRIGHT_BASE_URL`
- `E2E_ADMIN_EMAIL`
- `E2E_ADMIN_PASSWORD`
- `E2E_TEACHER_EMAIL`
- `E2E_TEACHER_PASSWORD`
- `E2E_STUDENT_EMAIL`
- `E2E_STUDENT_PASSWORD`

## Troubleshooting

### Frontend starts but API calls fail
- Confirm backend is running on expected port.
- Verify `FRONTEND_API_URL` and `proxy.conf.json`.
- Confirm backend `CLIENT_URL` allows frontend origin.

### Missing role menu items
- Confirm authenticated role in token/session.
- Verify route guard and sidebar role mappings.

### Analytics charts not rendering
- Confirm analytics route access for current role.
- Validate API responses and chart dataset mapping.

## Deployment Notes

Typical target: Vercel or any static hosting + CDN.

Recommended settings:
- Build command: `npm run build`
- Output directory: `dist/frontend/browser`

Production checklist:
- Set `FRONTEND_API_URL` to deployed backend API
- Keep backend `CLIENT_URL` aligned with frontend domain
- Use Node LTS in CI
