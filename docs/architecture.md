# Architecture

How RoomMate is put together, and why. For tables see [database](database.md); for one feature see
its [backend document](../backend/doc/README.md).

- [Overview](#overview)
- [What happens on a request](#what-happens-on-a-request)
- [Access control](#access-control)
- [Backend](#backend)
- [Frontend](#frontend)
- [Decisions](#decisions)
- [Known limits](#known-limits)

## Overview

```mermaid
flowchart LR
  subgraph browser [Browser]
    app[Angular app]
  end
  subgraph server [Node.js]
    api[Express API]
  end
  subgraph supabase [Supabase]
    auth[Auth]
    db[(Postgres)]
    files[Storage]
  end
  app -->|JSON over /api| api
  api -->|check passwords and tokens| auth
  api -->|all data| db
  api -->|uploads and signed links| files
  app -.->|download with a signed link| files
```

| Part | Technology | Responsible for |
| --- | --- | --- |
| Frontend | Angular 19, Tailwind CSS | Pages and forms. Holds no secrets and decides nothing about access |
| Backend | Node.js, Express 4 | Every rule: who may do what, validation, scoring, notifications |
| Supabase | Postgres, Auth, Storage | Keeps data, passwords and files |

## What happens on a request

A teacher opens the list of assignments:

```mermaid
sequenceDiagram
  participant A as Angular app
  participant E as Express API
  participant S as Supabase
  A->>E: GET /api/assignments with a token
  E->>S: Is this token valid?
  S-->>E: Yes, it belongs to this login
  E->>S: Which user is that? (remembered for 60 seconds)
  S-->>E: Avery, a teacher
  Note over E: Role check: may teachers read this?
  E->>S: Assignments of the class subjects Avery teaches
  S-->>E: Rows
  E-->>A: { success, data }
```

The token comes from `POST /api/auth/login`. The app keeps it in the browser and sends it with every
request. When it expires, the user signs in again.

## Access control

> [!IMPORTANT]
> The database enforces nothing. There are no row-level-security policies, and the backend connects
> with the service-role key. **A check missing from the code is a data leak.**

Every request passes three layers:

| Layer | Question | Code |
| --- | --- | --- |
| `requireAuth` | Who is this? | `shared/middlewares/auth.middleware.js` |
| `requireRole` | May this role use this endpoint? | `shared/middlewares/role.middleware.js` |
| `accessService` | Does this row belong to them? | `shared/access/access.service.js` |

The third layer is the one that is easy to forget. Without it, any parent could read the grades of
any child by changing an id in the address. It follows these links:

```mermaid
flowchart LR
  teacher[Teacher] --> cs[Class subject]
  cs --> room[Class]
  student[Student] -->|enrollment| room
  parent[Parent] -->|link made by an admin| student
  cs --> work[Assignments, quizzes,<br>materials, discussions]
```

- A **teacher** reaches what belongs to the class subjects they teach.
- A **student** reaches their own records and the content of classes they are enrolled in.
- A **parent** reaches the records of linked children, without draft report cards or quiz answers.
- An **admin** reaches everything except the direct messages of others.

Before adding an endpoint, read the [platform document](../backend/doc/platform.module.md).

## Backend

```text
backend/src/
├── app.js                # middleware and route mounts, in order
├── modules/<feature>/    # everything one feature owns
└── shared/               # what several features use
```

A request goes through `routes → controller → model → Supabase`. Logic that spans features, such as
quiz scoring, sits in a `*.service.js` file. Around that:

| Concern | How it works |
| --- | --- |
| Validation | Rules per endpoint. They check the form of the data, never who owns it |
| Errors | Database errors become fitting status codes. Stack traces appear only in development and tests |
| Audit log | Every change is recorded, with passwords and tokens removed |
| Caching | Some lists are reused for 10 seconds per user. A change clears them |
| Rate limits | Per IP address, stricter for sign-in and payments |
| API docs | Built from the routes and compared with the running app by the tests |

## Frontend

```text
frontend/src/app/
├── core/                 # sign-in, API client, layout
├── routes/               # one file per role
├── features/<feature>/   # pages per role, plus the API calls they share
└── shared/
```

Each role has its own set of pages, loaded when first opened. Guards send people to their own
workspace, but only for convenience: the backend makes the decision. GET responses are reused for 15
seconds, and saving anything clears them.

## Decisions

| Decision | Why | Price |
| --- | --- | --- |
| Access rules in the API, not in the database | One place to read and test them, in the same language as the rest | One missing check exposes data, so the tests call every route as every role |
| The browser never talks to the database | Its keys stay on the server and all rules apply | The API passes everything through |
| Code grouped by feature | A change usually touches one folder | Shared code needs a clear home, `shared/` |
| A quiz keeps a copy of its questions | Editing the question bank cannot change a quiz that was already taken | A correction must be made in both places |
| Report cards are stored, not calculated on view | A published card does not change when a grade is corrected later | It must be generated again to pick up changes |
| API docs checked by tests | Swagger cannot drift from the code | Each new route needs an entry |

## Known limits

- **One school.** There is no separation between several schools in one installation.
- **One backend process.** The cache and the rate limits live in memory, so several copies would each
  keep their own.
- **Payments are records.** No payment provider is connected, and an admin confirms payments through
  the API.
- **Quiz time limits are not enforced.** They are only shown.
- **No page to change or reset a password.**
- **Invoices do not become overdue by themselves.** Nothing runs on a schedule.
- **Teachers see only the attendance they recorded,** not what a colleague recorded for the same class.
- **Families are not told about a leave decision.** The reason for a rejection is stored, but only staff
  see it.
- **Class announcements need the API.** The form has no field for the class.
- **Anyone can message anyone,** including students and parents of other classes.
