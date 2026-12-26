<div align="center">

# school management system

**The full-stack school management system.**<br>
One app for admins, teachers, students and parents, from the timetable to the report card.

![Angular 19](https://img.shields.io/badge/Angular_19-dd0031?logo=angular&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0f766e?logo=tailwindcss&logoColor=white)
![Node.js 22](https://img.shields.io/badge/Node.js_22-3c873a?logo=nodedotjs&logoColor=white)
![Express 4](https://img.shields.io/badge/Express_4-222222?logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-336791?logo=postgresql&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-1c7c54?logo=supabase&logoColor=white)

[Features](#features) · [How it works](#how-it-works) · [Quick start](#quick-start) · [Documentation](#documentation) · [Contributing](#contributing)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/analytics-dark.png">
  <img src="docs/images/analytics-light.png" width="900" alt="The analytics page: filters, attendance rates and a chart of attendance by day">
</picture>

</div>

## About

A teacher marks a student absent. The parent is notified, the student sees it in their own
workspace, the attendance rate in analytics moves, and the next report card counts it. Nobody enters
anything twice.

That is the idea behind school management system: one system in which everyone in a school works with the same
records, and each person sees only what concerns them.

## Features

| Area | What you can do |
| --- | --- |
| **People and classes** | Manage accounts, classes, subjects, enrollments and the weekly timetable |
| **Coursework** | Set assignments, share materials, hand in files, grade with feedback |
| **Quizzes** | Reuse questions from a bank, score multiple choice automatically, grade essays by hand |
| **Attendance and leave** | Take the register; approved leave becomes an excused absence |
| **Report cards** | Generate them from grades, quizzes and attendance, publish them, save them as PDF |
| **Communication** | Send announcements and direct messages, run class discussions, share a calendar |
| **Operations** | Create invoices, record payments, lend equipment, follow analytics and an audit log |

It works in light and dark mode, on desktop and mobile.

### Four workspaces

| Admin: runs the school | Teacher: runs the class |
| --- | --- |
| ![Report cards with averages and status](docs/images/admin-report-cards.png) | ![Question bank and quiz form](docs/images/teacher-quizzes.png) |

| Student: learns and hands in | Parent: follows each child |
| --- | --- |
| ![A quiz with multiple choice answers](docs/images/student-quiz.png) | ![Grades and attendance of two children](docs/images/parent-dashboard.png) |

The [user guide](docs/user-guide.md) explains every role. All names and figures shown are demo data.

## How it works

```mermaid
flowchart LR
  people([Admin, teacher,<br>student, parent]) --> app
  subgraph roommate [school management system]
    app[Web app<br>Angular] -->|/api| api[API<br>Express]
  end
  subgraph supabase [Supabase]
    auth[Sign-in]
    db[(PostgreSQL)]
    files[File storage]
  end
  api --> auth
  api --> db
  api --> files
```

Every feature runs through the whole stack. This is what happens when a student submits a quiz:

| Step | Where | What happens |
| --- | --- | --- |
| 1 | Web app | The student answers and selects **Submit attempt** |
| 2 | API | Checks who they are, that they are a student, and that they are enrolled in this class |
| 3 | API | Checks the dates and the attempt limit, then scores the multiple choice answers |
| 4 | Database | Stores the attempt, once per student and attempt number |
| 5 | Web app | The student sees the score. The teacher finds any essays waiting for review |

The correct answers are never sent to students. All access rules live in the API, and the tests call
every endpoint as every role to check them. More in the [architecture guide](docs/architecture.md).

### Tech stack

| Layer | Built with |
| --- | --- |
| Interface | Angular 19, TypeScript, Tailwind CSS, Chart.js |
| API | Node.js, Express, express-validator, OpenAPI with Swagger |
| Data | PostgreSQL, Auth and Storage on Supabase |
| Quality | Node.js test runner, Playwright, ESLint |

## Quick start

You need [Node.js 22](https://nodejs.org) or later and a free [Supabase](https://supabase.com) project.

**1. Get the code and install everything**

```bash
git clone https://github.com/Chea-Ilong/school-management-fullstack.git
cd school-management-fullstack
npm install
```

**2. Create the database**

In the SQL editor of your Supabase project, run [`schema.sql`](backend/db/schema.sql), then
[`2026-04-01_add_analytics_rollups.sql`](backend/db/migrations/2026-04-01_add_analytics_rollups.sql).

**3. Connect it**

```bash
cp backend/.env.example backend/.env
```

Fill in the address and the two keys of your Supabase project.

**4. Add demo data and start**

```bash
npm run seed      # never run this on real data
npm run dev
```

**5. Open http://localhost:4200** and sign in:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@school.local` | `Admin123!` |
| Teacher | `teacher@school.local` | `Teacher123!` |
| Student | `student@school.local` | `Student123!` |
| Parent | `parent@school.local` | `Parent123!` |

Stuck? [Getting started](docs/getting-started.md) explains each step and the common problems.

### Commands

Run these from the top folder. They cover the whole project.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the app on port 4200 and the API on port 5000 |
| `npm run seed` | Adds demo data |
| `npm run check` | Runs the API tests, the lint and the build |
| `npm run test:e2e` | Tests the running system in a real browser |

## Project structure

```text
school-management-fullstack/
├── frontend/                 # the web app
│   ├── src/app/features/     # one folder per feature
│   └── e2e/                  # browser tests of the whole system
├── backend/                  # the API
│   ├── src/modules/          # one folder per feature
│   ├── db/                   # schema and migrations
│   └── test/
├── docs/                     # guides
└── package.json              # commands for the whole project
```

Both sides are organized by feature, so quizzes live in `frontend/src/app/features/quizzes` and
`backend/src/modules/quizzes`.

## Documentation

| Guide | For |
| --- | --- |
| [Getting started](docs/getting-started.md) | Installing it and fixing common problems |
| [User guide](docs/user-guide.md) | Using it as an admin, teacher, student or parent |
| [Architecture](docs/architecture.md) | How it works, why, and its [known limits](docs/architecture.md#known-limits) |
| [Database](docs/database.md) | Tables, relations and migrations |
| [Testing](docs/testing.md) | What is checked and how |
| [Deployment](docs/deployment.md) | Putting it online |
| [All documentation](docs/README.md) | Including one document per feature |

With the app running, the interactive API reference is at http://localhost:5000/api/docs.

## Contributing

Bug reports and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

No license has been chosen yet, so all rights are reserved by the author.
