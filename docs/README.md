# Features and architecture

For setup, demo logins and troubleshooting see the [main README](../README.md).

The system serves a single school. It covers daily school work and light online learning; it
is not a replacement for a full learning platform such as Moodle.

## Features

| Area | What it does |
| --- | --- |
| People | User accounts, student, teacher and parent profiles, links between parents and children |
| School structure | Classes, subjects, which teacher teaches what, enrollments, weekly timetable |
| Coursework | Assignments, submissions with files, learning materials, grades |
| Quizzes | Multiple choice and essay questions, question bank, attempt limits, automatic and manual scoring |
| Attendance | Daily register; approved leave is recorded as excused |
| Report cards | Generated from grades, quizzes and attendance, then published by an admin |
| Communication | Announcements, calendar, class discussions, direct messages, notifications |
| Operations | Invoices and payments, leave requests, asset inventory, analytics, audit log |

### Who sees what

| Role | Workspace |
| --- | --- |
| Admin | Everything above, for the whole school |
| Teacher | Their own classes: attendance, coursework, quizzes, grades, reports, analytics, discussions |
| Student | Their own classes: assignments, quizzes, materials, attendance, grades, reports, discussions |
| Parent | Each linked child, read-only, plus invoices, leave requests and messages |

## Architecture

```text
Angular app  ──►  Express API  ──►  Supabase
                  1. who is calling?       sign-in (Auth)
                  2. is the role allowed?  data (Postgres)
                  3. is this row theirs?   files (Storage)
```

1. The user signs in through the API, which checks the password with Supabase Auth.
2. The app sends the returned token with every request.
3. The API resolves the token to a user, checks the role, then checks that the requested row
   belongs to them.
4. The response goes back as `{ success, data, message }`.

**All access control is in the API.** The database has no row-level-security policies and the
API connects with the service-role key, so a missing check in the code is a data leak. Read
the [platform document](../backend/doc/platform.module.md) before adding an endpoint.

## Documentation

| Document | Covers |
| --- | --- |
| [backend/README.md](../backend/README.md) | API setup, configuration, scripts, tests |
| [backend/doc/](../backend/doc/README.md) | One document per feature: endpoints, rules, data, pitfalls |
| `/api/docs` on the running backend | API reference (Swagger) |
| [frontend/README.md](../frontend/README.md) | App structure, configuration, browser tests |
| [CLAUDE.md](../CLAUDE.md) | Conventions and design decisions for anyone changing the code |
| [docs/library-and-alumni-roadmap.md](library-and-alumni-roadmap.md) | Planned library and alumni features, not built yet |
