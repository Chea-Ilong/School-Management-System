# School Management System

A web app for running one school: classes, attendance, assignments, quizzes, grades, report
cards, billing and messaging, with separate workspaces for admins, teachers, students and
parents.

- **Frontend:** Angular 19, Tailwind CSS
- **Backend:** Node.js and Express
- **Database, sign-in and files:** Supabase

## Layout

```text
.
├── README.md                     # this file: setup and running
└── school-management-system/
    ├── README.md                 # features and architecture
    ├── CLAUDE.md                 # conventions for working on the code
    ├── backend/                  # REST API
    │   ├── db/                   # schema.sql and migrations
    │   ├── doc/                  # one document per feature
    │   ├── scripts/              # demo data, bulk data, load test
    │   ├── src/
    │   └── test/
    ├── frontend/                 # Angular app
    │   ├── e2e/                  # browser tests
    │   └── src/
    └── docs/                     # roadmap
```

## Setup

You need Node.js 22 (an LTS release), npm 10 or later, and a Supabase project.

### 1. Create the database

In the Supabase SQL editor, run these two files from `school-management-system/backend/db/`:

1. `schema.sql`
2. `migrations/2026-04-01_add_analytics_rollups.sql`, which adds two views the analytics page
   needs and `schema.sql` does not contain

To upgrade an existing database instead, run the files in `migrations/` that you have not
applied yet, in filename order.

### 2. Start the backend

```bash
cd school-management-system/backend
cp .env.example .env      # then fill in the three SUPABASE_ values
npm install
npm run seed              # optional: demo data and the logins below
npm run dev
```

`npm run seed` writes to the Supabase project named in `.env`. Do not run it against real data.

### 3. Start the frontend

In a second terminal:

```bash
cd school-management-system/frontend
npm install
npm start
```

### 4. Open it

| What | Address |
| --- | --- |
| App | http://localhost:4200 |
| API reference (Swagger) | http://localhost:5000/api/docs |
| API health check | http://localhost:5000/api/health |

## Demo logins

Created by `npm run seed`:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@school.local` | `Admin123!` |
| Teacher | `teacher@school.local`, `science.teacher@school.local`, `english.teacher@school.local` | `Teacher123!` |
| Student | `student@school.local`, `maria.garcia@school.local`, `noah.lee@school.local`, `sara.kim@school.local` | `Student123!` |
| Parent | `parent@school.local`, `daniel.parent@school.local` | `Parent123!` |

## Checking that everything works

| Check | Command | Needs Supabase |
| --- | --- | --- |
| Backend tests, including a smoke test that calls every API route as every role | `npm test` in `backend/` | no |
| Frontend code style | `npm run lint` in `frontend/` | no |
| Frontend compiles | `npm run build` in `frontend/` | no |
| Sign-in and main pages in a real browser | `npm run test:e2e` in `frontend/` | yes, with demo data |

Run `npx playwright install chromium` once before the browser tests. The backend tests replace
Supabase with a stand-in, so only the browser tests prove that the database itself works.

## Troubleshooting

| Problem | Cause and fix |
| --- | --- |
| Login fails with "fetch failed" or a 503 | The backend cannot reach Supabase. Free projects are paused when unused: open the Supabase dashboard and restore the project, or check `SUPABASE_URL`. |
| `Missing required environment variable` at start | `backend/.env` is missing or incomplete. |
| `EADDRINUSE` | Port 5000 or 4200 is in use. Stop the other process, or set `PORT` in `.env` and the same port in `frontend/proxy.conf.json`. |
| "Database schema is out of date" | Apply the missing migrations. |
| The browser blocks API calls (CORS) | `CLIENT_URL` in `backend/.env` must match the address of the frontend. |
| A parent sees nothing | No student is linked to them. An admin links them on the Parents page. |
| A teacher sees no classes | They have no class subject. An admin adds one on the Class subjects page. |

## Deployment

**Backend** (Render or any Node host): root `school-management-system/backend`, build
`npm install`, start `npm start`. Set `NODE_ENV=production`, the three `SUPABASE_` values and
`CLIENT_URL`. Behind a proxy or load balancer also set `TRUST_PROXY=true`.

**Frontend** (Vercel or any static host): root `school-management-system/frontend`, build
`npm run build`, output `dist/frontend/browser`. Set `FRONTEND_API_URL` to the address of the backend, ending in `/api`.

Never commit `.env`. The service-role key gives full access to the database.

## More documentation

- [Features and architecture](school-management-system/README.md)
- [Backend guide](school-management-system/backend/README.md)
- [Backend features, one document each](school-management-system/backend/doc/README.md)
- [Frontend guide](school-management-system/frontend/README.md)
