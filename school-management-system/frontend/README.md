# Frontend

Angular 19 app for the school management system, with a workspace per role.

For first-time setup see the [main README](../../README.md).

## Commands

| Command | What it does |
| --- | --- |
| `npm install` | Install |
| `npm start` | Start on http://localhost:4200 and pass `/api` on to the backend on port 5000 |
| `npm run build` | Production build in `dist/frontend/browser` |
| `npm run lint` | Check code style |
| `npm run test:e2e` | Browser tests, see below |

There are no unit tests.

## Structure

```text
frontend/
├── e2e/                        # Playwright tests
├── scripts/                    # writes the runtime configuration
└── src/
    ├── styles.css              # colors (light and dark) and shared classes
    └── app/
        ├── app.routes.ts
        ├── routes/             # one route file per role
        ├── core/               # sign-in, API client, guards, layout, sidebar
        ├── features/<feature>/ # everything one feature owns
        │   ├── data/           # API class and row types
        │   ├── admin/ teacher/ student/ parent/
        │   └── components/     # pieces those pages share
        └── shared/             # components and helpers used by several features
```

A feature only has the folders it needs.

## Pages

| Role | Pages |
| --- | --- |
| Admin | Dashboard, analytics, users, students, teachers, parents, classes, subjects, class subjects, enrollments, calendar, reports, announcements, discussions, billing, leave requests, assets, audit logs |
| Teacher | Dashboard, analytics, my classes, calendar, attendance, assignments, quizzes, materials, grades, reports, leave requests, announcements, discussions |
| Student | Dashboard, my classes, calendar, my assignments, quizzes, materials, my attendance, my grades, reports, announcements, discussions |
| Parent | Dashboard, financials, leave request, and per child: attendance, grades, report cards, assignments, materials, quizzes, timetable, announcements, calendar |
| Everyone | Messages, profile, notifications |

To add a page, add its route to the file of the role in `src/app/routes/` and a link in
`src/app/core/layout/sidebar/sidebar.config.ts`.

Guards keep each role in its own workspace, but they only control what is shown. The backend
decides what data a user can read.

## Configuration

`npm start` and `npm run build` write `src/assets/app-config.js` from one variable:

| Variable | Default | Purpose |
| --- | --- | --- |
| `FRONTEND_API_URL` | `/api` | Address of the API |

```bash
FRONTEND_API_URL=https://your-backend.example.com/api npm run build
```

The app reads the file when it loads, so the address can be changed after a build by editing
that file.

## Browser tests

```bash
npx playwright install chromium    # once
npm run test:e2e
```

Both servers are started if they are not running. The tests sign in for real, so they need a
reachable Supabase project with the demo data.

| Variable | Default |
| --- | --- |
| `PLAYWRIGHT_BASE_URL` | `http://127.0.0.1:4200` |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | the demo admin; the same exists for `TEACHER`, `STUDENT` and `PARENT` |

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Pages load but show no data | Check that the backend runs: http://localhost:5000/api/health |
| You are sent back to the login page | The token expired. Sign in again |
| Data looks old | GET responses are reused for up to 15 seconds. Saving anything clears them |
