# School Management System MVP (Validated Monorepo)

## Stack
- **Monorepo:** one repository
- **Frontend:** Angular + Tailwind CSS
- **Backend:** Node.js + Express.js
- **Database / Auth / Storage:** Supabase + PostgreSQL

---

# 1. Repository Structure

This should be **one repo** with two main apps:
- `frontend/`
- `backend/`

Recommended structure:

```txt
school-management-system/
├── frontend/
├── backend/
├── .gitignore
├── README.md
└── .env.example
```

## Why monorepo is a good fit here
- frontend and backend live together
- shared setup is easier
- one Git history
- easier local development for MVP
- simpler deployment documentation

---

# 2. Monorepo Package Strategy

Keep the monorepo structure, but **do not use a shared root `package.json`**.

That means:
- `frontend/package.json` handles frontend only
- `backend/package.json` handles backend only
- root folder is only for repository organization and documentation

Recommended structure:

```txt
school-management-system/
├── frontend/
│   └── package.json
├── backend/
│   └── package.json
├── README.md
├── .gitignore
└── .env.example
```

## Validation
This is fully valid for your MVP.

You do **not** need:
- npm workspaces
- shared root scripts
- Turborepo
- Nx
- shared package management at the root

This keeps the project simpler.

### How you run it
Frontend:
```bash
cd frontend
npm install
npm start
```

Backend:
```bash
cd backend
npm install
npm run dev
```

## Why monorepo is a good fit here
- frontend and backend live in one Git repo
- each app remains fully isolated
- simpler project organization
- easier for MVP delivery
- clearer separation of Angular and Express concerns

---

# 3. Project Goal

Build a **School Management System MVP** for three roles:
- **Admin**
- **Teacher**
- **Student**

The MVP should support:
- authentication
- role-based access
- student management
- teacher management
- class management
- subject management
- enrollment
- attendance
- assignments
- grades
- announcements

---

# 4. Architecture Validation

## Frontend: Feature-Based
Validated choice. This is the right structure for Angular here.

Each feature owns its own:
- pages
- components
- services
- models
- routes

That makes the frontend scalable and easier to maintain.

## Backend: MVC
Validated choice. This works well for Express MVPs.

Use:
- **Routes** for endpoint registration
- **Controllers** for request/response logic
- **Models** for Supabase/Postgres access
- **Middlewares** for auth, role checks, validation, and errors

## Important validation note
Because you are using **Supabase**, the “Model” layer is not an ORM model like Sequelize or Mongoose. It is better treated as a **data-access layer** inside the MVC pattern. That is still valid MVC for this stack.

---

# 5. User Roles

## Admin
Can:
- manage students
- manage teachers
- manage classes
- manage subjects
- enroll students into classes
- assign teachers to class subjects
- post announcements
- view overall dashboards

## Teacher
Can:
- view assigned classes
- mark attendance
- create assignments
- enter grades
- view students in their assigned classes
- read announcements

## Student
Can:
- view own profile
- view own enrolled classes
- view own attendance
- view own assignments
- view own grades
- read announcements

---

# 6. MVP Features

## Admin MVP
- Login
- Dashboard
- Student CRUD
- Teacher CRUD
- Class CRUD
- Subject CRUD
- Enroll students into classes
- Assign teachers to class subjects
- Create announcements

## Teacher MVP
- Login
- Dashboard
- View assigned classes
- Mark attendance
- Create assignments
- Grade students
- View announcements

## Student MVP
- Login
- Dashboard
- View enrolled classes
- View attendance
- View assignments
- View grades
- View announcements

---

# 7. Database Design Validation

The schema below is validated for the MVP and adjusted to avoid common issues.

## Key validation decisions
- `users.auth_user_id` links app users to Supabase Auth users
- `students.user_id` and `teachers.user_id` are **unique** because one app user should map to one student or teacher profile
- `enrollments` uses a composite uniqueness rule to prevent duplicate enrollment
- `attendance` uniqueness prevents multiple attendance rows for the same student/class/date
- `grades` uniqueness prevents duplicate grade rows for the same assignment/student
- `announcements.target_role` should allow `null` for global announcements
- `class_subjects` uses `unique (class_id, subject_id)` to ensure each subject is assigned to only one teacher per class

---

# 8. Database Schema

## Enable extension
```sql
create extension if not exists pgcrypto;
```

## Table: users
This stores application user profiles linked to Supabase Auth.

```sql
create table users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique not null,
  full_name text not null,
  email text unique not null,
  role text not null check (role in ('admin', 'teacher', 'student')),
  created_at timestamptz not null default now()
);
```

## Table: students
```sql
create table students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  student_code text unique not null,
  date_of_birth date,
  gender text,
  phone text,
  address text,
  created_at timestamptz not null default now()
);
```

## Table: teachers
```sql
create table teachers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique not null references users(id) on delete cascade,
  teacher_code text unique not null,
  specialization text,
  phone text,
  created_at timestamptz not null default now()
);
```

## Table: classes
```sql
create table classes (
  id uuid primary key default gen_random_uuid(),
  class_name text not null,
  grade_level text,
  section text,
  academic_year text not null,
  homeroom_teacher_id uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now()
);
```

## Table: subjects
```sql
create table subjects (
  id uuid primary key default gen_random_uuid(),
  subject_name text not null,
  subject_code text unique not null,
  created_at timestamptz not null default now()
);
```

## Table: class_subjects
This maps a subject taught by a teacher for a class.

```sql
create table class_subjects (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  subject_id uuid not null references subjects(id) on delete cascade,
  teacher_id uuid not null references teachers(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (class_id, subject_id)
);
```

## Table: enrollments
```sql
create table enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  enrolled_at timestamptz not null default now(),
  unique (student_id, class_id)
);
```

## Table: attendance
For this MVP, attendance is stored per student, per class, per date.

```sql
create table attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  date date not null,
  status text not null check (status in ('present', 'absent', 'late')),
  marked_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (student_id, class_id, date)
);
```

## Table: assignments
```sql
create table assignments (
  id uuid primary key default gen_random_uuid(),
  class_subject_id uuid not null references class_subjects(id) on delete cascade,
  title text not null,
  description text,
  due_date timestamptz,
  created_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now()
);
```

## Table: grades
```sql
create table grades (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  score numeric(5,2) not null,
  feedback text,
  graded_by uuid references teachers(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);
```

## Table: announcements
```sql
create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  target_role text null check (target_role in ('admin', 'teacher', 'student')),
  class_id uuid null references classes(id) on delete set null,
  posted_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
```

---

# 9. Schema Relationship Validation

Validated relationships:
- one authenticated account maps to one `users` row through `auth_user_id`
- a student user maps to one `students` row
- a teacher user maps to one `teachers` row
- a class contains many students through `enrollments`
- a class has many subject-teacher assignments through `class_subjects`
- assignments belong to a class subject
- grades belong to an assignment and student
- announcements can target all users, a role, or a class

## Important practical note
This MVP assumes:
- each student belongs to at most one user account
- each teacher belongs to at most one user account
- students can enroll in multiple classes only if your school model needs it

If your school uses **one main class per academic year**, this schema still works, but you may later add business rules on the backend to limit enrollment to one active class per year.

---

# 10. Backend Folder Structure (MVC)

```txt
backend/
└── src/
    ├── config/
    │   ├── env.js
    │   └── supabaseClient.js
    ├── controllers/
    │   ├── auth.controller.js
    │   ├── user.controller.js
    │   ├── student.controller.js
    │   ├── teacher.controller.js
    │   ├── class.controller.js
    │   ├── subject.controller.js
    │   ├── classSubject.controller.js
    │   ├── enrollment.controller.js
    │   ├── attendance.controller.js
    │   ├── assignment.controller.js
    │   ├── grade.controller.js
    │   └── announcement.controller.js
    ├── models/
    │   ├── user.model.js
    │   ├── student.model.js
    │   ├── teacher.model.js
    │   ├── class.model.js
    │   ├── subject.model.js
    │   ├── classSubject.model.js
    │   ├── enrollment.model.js
    │   ├── attendance.model.js
    │   ├── assignment.model.js
    │   ├── grade.model.js
    │   └── announcement.model.js
    ├── routes/
    │   ├── auth.routes.js
    │   ├── user.routes.js
    │   ├── student.routes.js
    │   ├── teacher.routes.js
    │   ├── class.routes.js
    │   ├── subject.routes.js
    │   ├── classSubject.routes.js
    │   ├── enrollment.routes.js
    │   ├── attendance.routes.js
    │   ├── assignment.routes.js
    │   ├── grade.routes.js
    │   └── announcement.routes.js
    ├── middlewares/
    │   ├── auth.middleware.js
    │   ├── role.middleware.js
    │   ├── validate.middleware.js
    │   └── error.middleware.js
    ├── utils/
    │   └── apiResponse.js
    ├── app.js
    └── server.js
├── package.json
├── .env
└── .env.example
```

## Backend validation notes
- structure is valid for MVC
- every route maps cleanly to a controller
- every controller maps to one data-access model file
- middleware is separated correctly
- no conflict with Supabase usage

---

# 11. Frontend Folder Structure (Feature-Based)

```txt
frontend/
└── src/
    └── app/
        ├── core/
        │   ├── guards/
        │   │   ├── auth.guard.ts
        │   │   └── role.guard.ts
        │   ├── interceptors/
        │   │   └── auth.interceptor.ts
        │   ├── layout/
        │   │   ├── main-layout/
        │   │   ├── navbar/
        │   │   └── sidebar/
        │   ├── services/
        │   │   ├── api.service.ts
        │   │   ├── auth.service.ts
        │   │   └── session.service.ts
        │   └── models/
        │       ├── auth.model.ts
        │       └── user.model.ts
        ├── shared/
        │   ├── components/
        │   ├── directives/
        │   ├── pipes/
        │   └── utils/
        ├── features/
        │   ├── auth/
        │   │   ├── pages/
        │   │   │   └── login-page/
        │   │   ├── components/
        │   │   ├── models/
        │   │   ├── services/
        │   │   └── auth.routes.ts
        │   ├── admin/
        │   │   ├── dashboard/
        │   │   ├── students/
        │   │   ├── teachers/
        │   │   ├── classes/
        │   │   ├── subjects/
        │   │   ├── enrollments/
        │   │   ├── class-subjects/
        │   │   ├── announcements/
        │   │   └── admin.routes.ts
        │   ├── teacher/
        │   │   ├── dashboard/
        │   │   ├── my-classes/
        │   │   ├── attendance/
        │   │   ├── assignments/
        │   │   ├── grades/
        │   │   ├── announcements/
        │   │   └── teacher.routes.ts
        │   └── student/
        │       ├── dashboard/
        │       ├── my-classes/
        │       ├── my-attendance/
        │       ├── my-assignments/
        │       ├── my-grades/
        │       ├── announcements/
        │       └── student.routes.ts
        ├── app.routes.ts
        └── app.component.ts
├── package.json
├── tailwind.config.js
├── postcss.config.js
└── angular.json
```

## Frontend validation notes
- feature-based structure is valid
- `core/` contains singleton app-wide concerns
- `shared/` contains reusable dumb UI pieces
- `features/` owns role-specific functionality
- this is cleaner than organizing everything by components/services globally

---

# 12. API Design Validation

Base URL:
```txt
/api
```

These endpoints are valid for the MVP.

## Auth
```txt
GET /api/auth/me
```

## Users
```txt
GET    /api/users
POST   /api/users
GET    /api/users/:id
PUT    /api/users/:id
DELETE /api/users/:id
```

## Students
```txt
GET    /api/students
POST   /api/students
GET    /api/students/:id
PUT    /api/students/:id
DELETE /api/students/:id
```

## Teachers
```txt
GET    /api/teachers
POST   /api/teachers
GET    /api/teachers/:id
PUT    /api/teachers/:id
DELETE /api/teachers/:id
```

## Classes
```txt
GET    /api/classes
POST   /api/classes
GET    /api/classes/:id
PUT    /api/classes/:id
DELETE /api/classes/:id
```

## Subjects
```txt
GET    /api/subjects
POST   /api/subjects
GET    /api/subjects/:id
PUT    /api/subjects/:id
DELETE /api/subjects/:id
```

## Class Subjects
```txt
GET    /api/class-subjects
POST   /api/class-subjects
GET    /api/class-subjects/:id
PUT    /api/class-subjects/:id
DELETE /api/class-subjects/:id
```

## Enrollments
```txt
GET    /api/enrollments
POST   /api/enrollments
DELETE /api/enrollments/:id
```

## Attendance
```txt
GET    /api/attendance
POST   /api/attendance
PUT    /api/attendance/:id
GET    /api/students/:id/attendance
```

## Assignments
```txt
GET    /api/assignments
POST   /api/assignments
GET    /api/assignments/:id
PUT    /api/assignments/:id
DELETE /api/assignments/:id
```

## Grades
```txt
GET    /api/grades
POST   /api/grades
PUT    /api/grades/:id
GET    /api/students/:id/grades
```

## Announcements
```txt
GET    /api/announcements
POST   /api/announcements
GET    /api/announcements/:id
PUT    /api/announcements/:id
DELETE /api/announcements/:id
```

## Validation notes on API shape
- CRUD coverage is consistent
- route naming is clean
- nested student-specific reads for grades and attendance make sense
- class-subject assignment has its own resource, which is correct

---

# 13. Auth and Authorization Validation

## Recommended auth flow
1. user logs in from Angular using Supabase Auth
2. Supabase returns access token
3. Angular stores session securely in the client app
4. Angular sends `Authorization: Bearer <token>` to Express
5. Express verifies the token
6. Express loads role/profile from `users`
7. middleware enforces role access

This flow is valid.

## Important security validation
- **Do not** expose `SUPABASE_SERVICE_ROLE_KEY` in frontend
- use `SUPABASE_ANON_KEY` only in frontend
- use `SUPABASE_SERVICE_ROLE_KEY` only in backend
- sensitive CRUD should go through backend only

---

# 14. Backend Responsibility Validation

## Routes
Valid usage:
- define endpoints
- attach auth/role middleware
- call controller functions

## Controllers
Valid usage:
- parse params/body/query
- call model/data-access functions
- return structured JSON
- forward errors to error middleware

## Models
Valid usage:
- run Supabase/Postgres queries
- perform joins/selects/inserts/updates/deletes
- return raw or shaped data

## Middleware
Valid usage:
- verify JWT
- check role permissions
- validate request payloads
- centralize error handling

This separation is clean and correct.

---

# 15. Frontend Responsibility Validation

## Core
Should contain:
- auth guard
- role guard
- token interceptor
- auth service
- session state
- app layout

## Shared
Should contain:
- reusable UI pieces
- stateless utilities
- common table/form components

## Features
Should contain:
- feature pages
- feature-specific components
- feature-specific models
- feature-specific services
- feature routing

This is correct for Angular.

---

# 16. Recommended API Response Shape

Use one consistent format.

## Success
```json
{
  "success": true,
  "data": []
}
```

## Success with message
```json
{
  "success": true,
  "message": "Student created successfully",
  "data": {}
}
```

## Error
```json
{
  "success": false,
  "message": "Something went wrong"
}
```

Validated. Keep this consistent across all endpoints.

---

# 17. Environment Variables

## Root `.env.example`
For documentation only.

```env
# backend
PORT=5000
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
CLIENT_URL=http://localhost:4200

# frontend
# Angular does not use .env files.
# Configure frontend values in: frontend/src/environments/environment.ts
```

## Actual usage validation
For Angular, do **not** rely on `NG_APP_*` like Vite or Next. Angular normally uses environment files.

So use:
- `backend/.env` for backend
- `frontend/src/environments/environment.ts` for frontend

That is the correct setup.

## Backend `.env`
```env
PORT=5000
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
CLIENT_URL=http://localhost:4200
```

## Frontend `src/environments/environment.ts`
```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:5000/api',
  supabaseUrl: 'your_supabase_project_url',
  supabaseAnonKey: 'your_supabase_anon_key'
};
```

---

# 18. Packages Validation

## Root
No root package installation is required.

## Backend
```bash
npm install express cors dotenv helmet morgan @supabase/supabase-js express-validator
npm install -D nodemon
```

## Frontend
```bash
npm install @supabase/supabase-js
npm install -D tailwindcss postcss autoprefixer
```

## Angular note
`@angular/router`, `@angular/forms`, and `@angular/common/http` are usually included or used through Angular itself depending on setup, so do not over-install unnecessarily.

---

# 19. Design System and Colors

## Primary Color
Use your provided orange as the main brand color:

```txt
Primary: #ED6D1C
```

## Neutral Colors
Use the light neutral shown in your image as a supporting surface color:

```txt
Neutral light: #EBECEC
```

## Recommended UI usage
- primary buttons: `#ED6D1C`
- active sidebar item: `#ED6D1C`
- links and highlights: `#ED6D1C`
- page background or soft panels: `#EBECEC`
- cards: white
- main text: dark gray or near-black

## Tailwind recommendation
Extend Tailwind with custom colors like:
- `brand-primary: #ED6D1C`
- `brand-surface: #EBECEC`

This is a good palette for a clean school dashboard UI.

---

# 20. Dashboard Plan

## Admin Dashboard
Cards:
- total students
- total teachers
- total classes
- total announcements

Sections:
- recent students
- recent announcements

## Teacher Dashboard
Cards:
- assigned classes
- assignments due
- attendance entries today

Sections:
- class summary
- recent assignments

## Student Dashboard
Cards:
- enrolled classes
- pending assignments
- attendance percentage
- average grade

Sections:
- latest announcements
- upcoming due dates

Validated. Good MVP scope.

---

# 21. Practical Constraints Validated

These are the main things to watch for:

## Constraint 1: Attendance granularity
Current schema tracks attendance by `student + class + date`.
That is valid for MVP.
If later you need attendance by subject period or session, add `class_subject_id` or timetable support in v2.

## Constraint 2: Student enrollment rules
Current schema allows a student to enroll in multiple classes.
That is not wrong.
If your school only allows one active class per academic year, enforce that rule in backend logic later.

## Constraint 3: User creation flow
Creating a teacher or student likely requires:
1. create Supabase Auth account
2. create `users` row
3. create `teachers` or `students` row

That should be handled in admin backend logic, not directly from frontend.

## Constraint 4: RLS
If you use backend with service role for all protected operations, keep RLS policies simple and do not rely on frontend direct writes for protected school data.

---

# 22. Suggested Development Order

## Phase 1
- create monorepo
- initialize `frontend/` Angular app
- initialize `backend/` Express app
- setup Tailwind
- setup Supabase project
- create schema

## Phase 2
- implement auth flow
- implement `users` sync with Supabase Auth
- setup route guards and backend middleware

## Phase 3
- build admin features
  - students
  - teachers
  - classes
  - subjects
  - class-subject assignment
  - enrollments

## Phase 4
- build teacher features
  - my classes
  - attendance
  - assignments
  - grades

## Phase 5
- build student features
  - my classes
  - my attendance
  - my assignments
  - my grades
  - announcements

## Phase 6
- validation
- empty states
- search/filter
- polishing
- deployment prep

---

# 23. Final Validation Summary

## Validated and good
- one repo monorepo with `frontend/` and `backend/`
- Angular feature-based frontend
- Express MVC backend
- Supabase Auth + Postgres usage
- API structure
- schema relationships
- role-based access flow
- root script strategy

## Minor corrections already applied
- clarified monorepo structure
- fixed environment guidance for Angular
- clarified MVC model layer under Supabase
- validated uniqueness constraints
- validated nullable global announcements
- added `class-subjects` feature on frontend
- used `timestamptz` consistently
- fixed `class_subjects` unique constraint to `(class_id, subject_id)`
- added `announcements/` folder to teacher feature structure
- fixed root `.env.example` to remove invalid Angular env vars

## Recommended final architecture
- **Frontend:** Angular + Tailwind, feature-based
- **Backend:** Express + MVC, service-role protected
- **Database:** Supabase Postgres
- **Repo structure:** one monorepo with separate frontend and backend folders

---

# 24. Best Next Deliverable

The next strongest step is:
**generate the actual monorepo boilerplate with backend and frontend starter files matching this validated structure.**

